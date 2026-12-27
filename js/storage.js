import { calculateBOP, calculateBTKL, calculateReceipt } from "./calc.js";
import { getProductCategory } from "./product.js";

export const STORAGE_KEY = "puskot.hpp.v1";
export const DRAFT_STORAGE_KEY = "puskot.hpp.draft.v1";

const MAX_IMPORT_BYTES = 1_000_000;
const MAX_DRAFT_BYTES = 1_000_000;
const PHOTO_PATH_PATTERN = /^assets\/img\/menu\/[a-z0-9-]+\.(?:jpg|png|webp)$/i;
const PRODUCT_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FORMULA_CELL_PATTERN = /^[\t\r\n ]*[=+\-@]/;
const DRAFT_FIELDS = [
  "businessName",
  "businessLocation",
  "businessPeriod",
  "productName",
  "productUnit",
  "productPrice",
  "productionQuantity",
  "targetMargin",
];
const DRAFT_ROW_GROUPS = ["materials", "labor", "overhead"];
const DRAFT_ROW_FIELDS = {
  materials: ["name", "quantity", "unit", "rate"],
  labor: ["name", "workers", "hourlyRate", "duration", "conversionNote"],
  overhead: [
    "name",
    "category",
    "mode",
    "periodCost",
    "basis",
    "periodQuantity",
    "sessionQuantity",
    "directAmount",
    "note",
  ],
};

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function requireText(value, label, maxLength = 120) {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    throw new Error(`${label} tidak valid.`);
  }
  return value.trim();
}

function requireNonNegativeNumber(value, label) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new Error(`${label} tidak valid.`);
  }
  return value;
}

function normalizeRows(rows, category) {
  if (!Array.isArray(rows)) {
    throw new Error(`Daftar ${category} tidak valid.`);
  }

  const label = category === "bahan baku"
    ? "BBB"
    : category === "tenaga kerja"
      ? "BTKL"
      : "BOP";
  const isBlank = (value) => value === undefined || value === null || value === "";
  const nonBlankRows = rows.filter((row) => {
    if (!isRecord(row)) {
      return true;
    }
    const fields = category === "bahan baku"
      ? [row.nama, row.qty, row.satuan, row.harga]
      : category === "tenaga kerja"
        ? [row.posisi, row.jumlahPekerja, row.tarifPerJam, row.durasiJamAlokasi]
        : [
          row.namaBiaya,
          row.totalBiayaPeriode,
          row.dasarAlokasi,
          row.jumlahDasarPeriode,
          row.jumlahDasarSesi,
          row.nominal,
          row.keterangan,
        ];
    const legacyFields = category === "tenaga kerja"
      ? [row.nama, row.jumlah, row.satuan, row.tarif]
      : category === "overhead"
        ? [row.nama, row.jumlah, row.tarif]
        : [];
    return [...fields, ...legacyFields].some((value) => !isBlank(value));
  });
  if (nonBlankRows.length === 0) {
    throw new Error(`${label}: minimal satu baris biaya valid harus diisi.`);
  }

  return nonBlankRows.map((row, index) => {
    const rowLabel = `${label} baris ${index + 1}`;
    if (!isRecord(row)) {
      throw new Error(`${rowLabel}: data baris tidak valid.`);
    }

    if (category === "tenaga kerja") {
      if (row.jumlah !== undefined || row.tarif !== undefined) {
        if (row.satuan !== "jam") {
          throw new Error(
            `${rowLabel}: data lama memakai satuan ${row.satuan || "tidak diketahui"}; konversi ke tarif per jam sebelum memuat.`,
          );
        }
        const name = requireText(row.nama, `${rowLabel}: posisi`);
        const duration = requireNonNegativeNumber(row.jumlah, `${rowLabel}: durasi jam`);
        const rate = requireNonNegativeNumber(row.tarif, `${rowLabel}: tarif per jam`);
        if (duration <= 0) {
          throw new Error(`${rowLabel}: durasi alokasi harus lebih dari 0.`);
        }
        return {
          posisi: name,
          jumlahPekerja: 1,
          tarifPerJam: rate,
          durasiJamAlokasi: duration,
          catatanKonversi: "Data lama jam dikonversi dengan 1 pekerja.",
        };
      }

      const posisi = requireText(row.posisi, `${rowLabel}: posisi`);
      const jumlahPekerja = requireNonNegativeNumber(
        row.jumlahPekerja,
        `${rowLabel}: jumlah pekerja`,
      );
      const tarifPerJam = requireNonNegativeNumber(
        row.tarifPerJam,
        `${rowLabel}: tarif per jam`,
      );
      const durasiJamAlokasi = requireNonNegativeNumber(
        row.durasiJamAlokasi,
        `${rowLabel}: durasi alokasi`,
      );
      if (jumlahPekerja <= 0 || durasiJamAlokasi <= 0) {
        throw new Error(`${rowLabel}: pekerja dan durasi alokasi harus lebih dari 0.`);
      }
      if (!Number.isFinite(jumlahPekerja * tarifPerJam * durasiJamAlokasi)) {
        throw new Error(`${rowLabel}: subtotal tenaga kerja terlalu besar.`);
      }
      const normalized = {
        posisi,
        jumlahPekerja,
        tarifPerJam,
        durasiJamAlokasi,
      };
      if (row.catatanKonversi !== undefined) {
        normalized.catatanKonversi = requireText(
          row.catatanKonversi,
          `${rowLabel}: catatan konversi`,
        );
      }
      return normalized;
    }

    if (category === "overhead") {
      if (row.jumlah !== undefined || row.tarif !== undefined) {
        const namaBiaya = requireText(row.nama, `${rowLabel}: nama biaya`);
        const jumlah = requireNonNegativeNumber(row.jumlah, `${rowLabel}: jumlah`);
        const tarif = requireNonNegativeNumber(row.tarif, `${rowLabel}: tarif`);
        const nominal = jumlah * tarif;
        if (!Number.isFinite(nominal)) {
          throw new Error(`${rowLabel}: nominal data lama terlalu besar.`);
        }
        return {
          namaBiaya,
          kategori: "Variabel",
          modeAlokasi: "langsung",
          nominal,
          keterangan: "Data lama dikonversi sebagai nominal langsung.",
        };
      }
      const namaBiaya = requireText(row.namaBiaya, `${rowLabel}: nama biaya`);
      if (!["Tetap", "Variabel", "Bahan Penolong"].includes(row.kategori)) {
        throw new Error(`${rowLabel}: kategori BOP tidak valid.`);
      }
      if (row.modeAlokasi === "langsung") {
        const nominal = requireNonNegativeNumber(row.nominal, `${rowLabel}: nominal`);
        const keterangan = requireText(row.keterangan, `${rowLabel}: keterangan`);
        return {
          namaBiaya,
          kategori: row.kategori,
          modeAlokasi: "langsung",
          nominal,
          keterangan,
        };
      }
      if (row.modeAlokasi === "alokasi") {
        const totalBiayaPeriode = requireNonNegativeNumber(
          row.totalBiayaPeriode,
          `${rowLabel}: total biaya periode`,
        );
        const dasarAlokasi = requireText(row.dasarAlokasi, `${rowLabel}: dasar alokasi`, 60);
        const jumlahDasarPeriode = requireNonNegativeNumber(
          row.jumlahDasarPeriode,
          `${rowLabel}: jumlah dasar periode`,
        );
        const jumlahDasarSesi = requireNonNegativeNumber(
          row.jumlahDasarSesi,
          `${rowLabel}: jumlah dasar sesi`,
        );
        if (jumlahDasarPeriode <= 0 || jumlahDasarSesi <= 0) {
          throw new Error(`${rowLabel}: dasar alokasi periode dan sesi harus lebih dari 0.`);
        }
        const tarifBOP = totalBiayaPeriode / jumlahDasarPeriode;
        const nominal = tarifBOP * jumlahDasarSesi;
        if (!Number.isFinite(nominal)) {
          throw new Error(`${rowLabel}: nominal alokasi terlalu besar.`);
        }
        return {
          namaBiaya,
          kategori: row.kategori,
          modeAlokasi: "alokasi",
          totalBiayaPeriode,
          dasarAlokasi,
          jumlahDasarPeriode,
          jumlahDasarSesi,
        };
      }
      throw new Error(`${rowLabel}: mode BOP harus langsung atau alokasi.`);
    }

    if (typeof row.nama !== "string" || !row.nama.trim()) {
      throw new Error(`${rowLabel}: nama belum diisi.`);
    }
    const name = requireText(row.nama, `Nama ${category}`);
    if (category === "bahan baku") {
      const qty = requireNonNegativeNumber(row.qty, "Jumlah bahan baku");
      if (qty <= 0) {
        throw new Error(`${rowLabel}: jumlah harus lebih dari 0.`);
      }
      const harga = requireNonNegativeNumber(row.harga, "Harga bahan baku");
      if (!Number.isFinite(qty * harga)) {
        throw new Error("Subtotal bahan baku terlalu besar.");
      }
      if (typeof row.satuan !== "string" || !row.satuan.trim()) {
        throw new Error(`${rowLabel}: satuan belum diisi.`);
      }
      return {
        nama: name,
        qty,
        satuan: requireText(row.satuan, "Satuan bahan baku", 30),
        harga,
      };
    }

    const jumlah = requireNonNegativeNumber(row.jumlah, `Jumlah ${category}`);
    if (jumlah <= 0) {
      throw new Error(`${rowLabel}: jumlah harus lebih dari 0.`);
    }
    const tarif = requireNonNegativeNumber(row.tarif, `Tarif ${category}`);
    if (!Number.isFinite(jumlah * tarif)) {
      throw new Error(`Subtotal ${category} terlalu besar.`);
    }
    const normalized = {
      nama: name,
      jumlah,
      tarif,
    };
    if (category === "tenaga kerja") {
      const unit = requireText(row.satuan, "Satuan tenaga kerja", 30);
      if (!["jam", "shift", "bulan"].includes(unit)) {
        throw new Error("Satuan tenaga kerja tidak didukung.");
      }
      normalized.satuan = unit;
    }
    return normalized;
  });
}

export function normalizeCalculationData(value) {
  if (!isRecord(value) || value.schemaVersion !== 1) {
    throw new Error("Skema JSON tidak didukung.");
  }
  if (!isRecord(value.usaha) || !isRecord(value.produk)) {
    throw new Error("Data usaha atau produk tidak valid.");
  }
  if (
    typeof value.produk.id !== "string"
    || !PRODUCT_ID_PATTERN.test(value.produk.id)
  ) {
    throw new Error("ID produk tidak valid.");
  }
  if (
    typeof value.produk.foto !== "string"
    || !PHOTO_PATH_PATTERN.test(value.produk.foto)
  ) {
    throw new Error("Path foto produk tidak valid.");
  }
  if (!Number.isInteger(value.qtyProduksi) || value.qtyProduksi <= 0) {
    throw new Error("Jumlah produksi tidak valid.");
  }
  if (
    typeof value.usaha.periode !== "string"
    || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value.usaha.periode)
  ) {
    throw new Error("Periode usaha tidak valid.");
  }

  const normalized = {
    schemaVersion: 1,
    usaha: {
      nama: requireText(value.usaha.nama, "Nama usaha"),
      lokasi: requireText(value.usaha.lokasi, "Lokasi usaha"),
      periode: value.usaha.periode,
    },
    produk: {
      id: value.produk.id,
      nama: requireText(value.produk.nama, "Nama produk"),
      satuan: requireText(value.produk.satuan, "Satuan produk", 30),
      foto: value.produk.foto,
      hargaJual: requireNonNegativeNumber(value.produk.hargaJual, "Harga jual"),
    },
    qtyProduksi: value.qtyProduksi,
    bahan: normalizeRows(value.bahan, "bahan baku"),
    btkl: normalizeRows(value.btkl, "tenaga kerja"),
    bop: normalizeRows(value.bop, "overhead"),
  };

  for (const [label, total] of [
    ["Total bahan baku", normalized.bahan.reduce((sum, row) => sum + row.qty * row.harga, 0)],
    ["Total tenaga kerja", calculateBTKL(normalized.btkl)],
    ["Total overhead", calculateBOP(normalized.bop)],
  ]) {
    if (!Number.isFinite(total)) {
      throw new Error(`${label} terlalu besar.`);
    }
  }

  return normalized;
}

export function normalizeCalculationDraft(value) {
  if (!isRecord(value) || value.draftVersion !== 1) {
    throw new Error("Versi draft kalkulator tidak didukung.");
  }
  if (
    typeof value.productId !== "string"
    || !PRODUCT_ID_PATTERN.test(value.productId)
    || typeof value.dirty !== "boolean"
    || !isRecord(value.fields)
    || !isRecord(value.rows)
  ) {
    throw new Error("Struktur draft kalkulator tidak valid.");
  }

  const fields = {};
  for (const field of DRAFT_FIELDS) {
    const fieldValue = value.fields[field];
    if (typeof fieldValue !== "string" || fieldValue.length > 10_000) {
      throw new Error(`Nilai draft ${field} tidak valid.`);
    }
    fields[field] = fieldValue;
  }

  const rows = {};
  for (const group of DRAFT_ROW_GROUPS) {
    if (!Array.isArray(value.rows[group])) {
      throw new Error(`Daftar draft ${group} tidak valid.`);
    }
    rows[group] = value.rows[group].map((row, index) => {
      if (!isRecord(row)) {
        throw new Error(`Baris draft ${group} tidak valid.`);
      }
      const legacyFields = ["name", "quantity", "unit", "rate"];
      const isLegacy = legacyFields.every((field) => typeof row[field] === "string")
        && !DRAFT_ROW_FIELDS[group].every((field) => Object.hasOwn(row, field));
      if (isLegacy && group === "labor") {
        if (
          (row.quantity !== "" || row.rate !== "")
          && row.unit !== "jam"
        ) {
          throw new Error(
            `Draft BTKL baris ${index + 1} memakai satuan ${row.unit || "tidak diketahui"}; isi ulang dengan alokasi per jam.`,
          );
        }
        row = {
          name: row.name,
          workers: row.quantity === "" ? "" : "1",
          hourlyRate: row.rate,
          duration: row.unit === "jam" ? row.quantity : "",
          conversionNote: row.quantity !== "" || row.rate !== ""
            ? "Draft lama jam dikonversi dengan 1 pekerja."
            : "",
        };
      } else if (isLegacy && group === "overhead") {
        const amount = row.quantity !== "" && row.rate !== ""
          ? String(Number(row.quantity) * Number(row.rate))
          : "";
        row = {
          name: row.name,
          category: row.name ? "Variabel" : "",
          mode: row.name ? "langsung" : "",
          periodCost: "",
          basis: "",
          periodQuantity: "",
          sessionQuantity: "",
          directAmount: amount,
          note: amount ? "Draft BOP lama dikonversi sebagai nominal langsung." : "",
        };
      }
      const normalizedRow = {};
      for (const field of DRAFT_ROW_FIELDS[group]) {
        const fieldValue = row[field] ?? "";
        if (typeof fieldValue !== "string" || fieldValue.length > 10_000) {
          throw new Error(`Nilai baris draft ${group} tidak valid.`);
        }
        normalizedRow[field] = fieldValue;
      }
      return normalizedRow;
    });
  }

  return {
    draftVersion: 1,
    productId: value.productId,
    dirty: value.dirty,
    fields,
    rows,
  };
}

export function shouldConfirmDraftReplacement(draft, nextProductId) {
  return Boolean(
    draft
    && draft.dirty
    && draft.productId !== nextProductId
  );
}

export function serializeCalculationDraft(value) {
  const serialized = JSON.stringify(normalizeCalculationDraft(value));
  if (new TextEncoder().encode(serialized).byteLength > MAX_DRAFT_BYTES) {
    throw new Error("Ukuran draft kalkulator melebihi batas 1 MB.");
  }
  return serialized;
}

export function parseCalculationDraft(text) {
  if (
    typeof text !== "string"
    || new TextEncoder().encode(text).byteLength > MAX_DRAFT_BYTES
  ) {
    throw new Error("Ukuran draft kalkulator melebihi batas 1 MB.");
  }

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Draft kalkulator rusak dan tidak dapat dibaca.");
  }
  return normalizeCalculationDraft(parsed);
}

export function loadCalculationDraft(storage = globalThis.sessionStorage) {
  let raw;
  try {
    raw = storage.getItem(DRAFT_STORAGE_KEY);
  } catch {
    throw new Error("Draft tidak dapat dibaca dari penyimpanan sesi.");
  }
  return raw === null ? null : parseCalculationDraft(raw);
}

export function saveCalculationDraft(
  value,
  storage = globalThis.sessionStorage,
) {
  const draft = normalizeCalculationDraft(value);
  const serialized = serializeCalculationDraft(draft);
  try {
    storage.setItem(DRAFT_STORAGE_KEY, serialized);
  } catch {
    throw new Error("Draft tidak dapat disimpan ke penyimpanan sesi.");
  }
}

export function clearCalculationDraft(storage = globalThis.sessionStorage) {
  try {
    storage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    throw new Error("Draft tidak dapat dihapus dari penyimpanan sesi.");
  }
}

export function serializeCalculationJSON(value) {
  return JSON.stringify(normalizeCalculationData(value), null, 2);
}

export function parseCalculationJSON(text) {
  if (typeof text !== "string" || new TextEncoder().encode(text).byteLength > MAX_IMPORT_BYTES) {
    throw new Error("Ukuran berkas JSON melebihi batas 1 MB.");
  }

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Berkas JSON tidak dapat dibaca.");
  }
  return normalizeCalculationData(parsed);
}

function csvCell(value) {
  let text = String(value);
  if (FORMULA_CELL_PATTERN.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replaceAll('"', '""')}"`;
}

export function createCalculationCSV(value) {
  return createCalculationHistoryCSV([value]);
}

export function createCalculationHistoryCSV(values) {
  if (!Array.isArray(values)) {
    throw new Error("Data laporan CSV tidak valid.");
  }
  const records = values.map(normalizeCalculationData);
  const rows = [
    ["RINGKASAN"],
    [
      "Periode",
      "Produk",
      "Kategori",
      "Jumlah Produksi",
      "Total BBB",
      "Total BTKL",
      "Total BOP",
      "Total Biaya Produksi",
      "HPP per Unit",
      "Harga Jual",
      "Margin %",
    ],
  ];

  for (const record of records) {
    const result = calculateReceipt({
      qty: record.qtyProduksi,
      materials: record.bahan,
      labor: record.btkl,
      overhead: record.bop,
      sellingPrice: record.produk.hargaJual,
      targetMargin: 40,
    });
    if (!result.valid) {
      throw new Error(`Laporan CSV ${record.produk.nama} tidak valid: ${result.message}`);
    }
    rows.push([
      record.usaha.periode,
      record.produk.nama,
      getProductCategory(record.produk.id) ?? "Lainnya",
      record.qtyProduksi,
      result.bbb,
      result.btkl,
      result.bop,
      result.total,
      result.hpp,
      record.produk.hargaJual,
      result.margin.toFixed(2),
    ]);
  }

  rows.push([]);
  rows.push(["RINCIAN BIAYA"]);
  rows.push(["CATATAN", "Data biaya: simulasi/estimasi harga pasar"]);
  rows.push([
    "Jenis",
    "Periode",
    "Produk",
    "Kategori biaya",
    "Nama/posisi",
    "Jumlah/rincian",
    "Satuan/dasar",
    "Tarif",
    "Subtotal",
    "Keterangan",
  ]);
  for (const record of records) {
    for (const item of record.bahan) {
      rows.push([
        "BBB",
        record.usaha.periode,
        record.produk.nama,
        "",
        item.nama,
        item.qty,
        item.satuan,
        item.harga,
        item.qty * item.harga,
        "",
      ]);
    }
    for (const item of record.btkl) {
      rows.push([
        "BTKL",
        record.usaha.periode,
        record.produk.nama,
        "",
        item.posisi,
        `${item.jumlahPekerja} pekerja x ${item.durasiJamAlokasi} jam`,
        "jam",
        item.tarifPerJam,
        item.jumlahPekerja * item.tarifPerJam * item.durasiJamAlokasi,
        item.catatanKonversi ?? "",
      ]);
    }
    for (const item of record.bop) {
      const allocated = item.modeAlokasi === "alokasi";
      const rate = allocated
        ? item.totalBiayaPeriode / item.jumlahDasarPeriode
        : "";
      const amount = allocated ? rate * item.jumlahDasarSesi : item.nominal;
      rows.push([
        "BOP",
        record.usaha.periode,
        record.produk.nama,
        item.kategori,
        item.namaBiaya,
        allocated
          ? `${item.jumlahDasarSesi} ${item.dasarAlokasi}`
          : "Langsung",
        allocated ? item.dasarAlokasi : "",
        rate,
        amount,
        allocated
          ? `${item.totalBiayaPeriode} / ${item.jumlahDasarPeriode}`
          : item.keterangan,
      ]);
    }
  }

  return `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}\r\n`;
}

function normalizeHistoryRecord(value) {
  if (!isRecord(value) || typeof value.savedAt !== "string") {
    throw new Error("Data riwayat tidak valid.");
  }
  const timestamp = new Date(value.savedAt);
  if (!Number.isFinite(timestamp.getTime()) || timestamp.toISOString() !== value.savedAt) {
    throw new Error("Tanggal riwayat tidak valid.");
  }
  return {
    ...normalizeCalculationData(value),
    savedAt: value.savedAt,
  };
}

export function loadCalculationHistoryWithStatus(storage = globalThis.localStorage) {
  let raw;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    throw new Error("Riwayat tidak dapat dibaca dari penyimpanan perangkat.");
  }
  if (raw === null) {
    return { records: [], skippedCount: 0 };
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Data riwayat rusak dan tidak dapat dibaca.");
  }
  if (!Array.isArray(parsed)) {
    throw new Error("Format data riwayat tidak valid.");
  }

  const records = [];
  let skippedCount = 0;
  for (const value of parsed) {
    try {
      records.push(normalizeHistoryRecord(value));
    } catch {
      skippedCount += 1;
    }
  }
  return { records, skippedCount };
}

export function loadCalculationHistory(storage = globalThis.localStorage) {
  return loadCalculationHistoryWithStatus(storage).records;
}

export function saveCalculationHistory(
  value,
  storage = globalThis.localStorage,
  savedAt = new Date().toISOString(),
) {
  const data = normalizeCalculationData(value);
  const record = normalizeHistoryRecord({ ...data, savedAt });
  const history = loadCalculationHistory(storage);
  const updated = [record, ...history];
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    throw new Error("Riwayat penuh atau tidak dapat disimpan. Data pada layar tetap ada.");
  }
  return updated;
}

export function deleteCalculationHistoryRecord(value, storage = globalThis.localStorage) {
  let raw;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    throw new Error("Riwayat tidak dapat dibaca dari penyimpanan perangkat.");
  }
  if (raw === null) {
    throw new Error("Record riwayat yang akan dihapus tidak ditemukan.");
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Data riwayat rusak dan tidak dapat dibaca.");
  }
  if (!Array.isArray(parsed)) {
    throw new Error("Format data riwayat tidak valid.");
  }

  const target = normalizeHistoryRecord(value);
  const targetJSON = JSON.stringify(target);
  const rawIndex = parsed.findIndex((candidate) => {
    try {
      return JSON.stringify(normalizeHistoryRecord(candidate)) === targetJSON;
    } catch {
      return false;
    }
  });
  if (rawIndex < 0) {
    throw new Error("Record riwayat yang akan dihapus tidak ditemukan.");
  }

  parsed.splice(rawIndex, 1);
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    throw new Error("Record riwayat tidak dapat dihapus dari penyimpanan.");
  }
  return loadCalculationHistoryWithStatus(storage);
}
