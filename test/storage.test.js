import test from "node:test";
import assert from "node:assert/strict";

import {
  createCalculationCSV,
  clearCalculationDraft,
  loadCalculationDraft,
  loadCalculationHistory,
  normalizeCalculationData,
  parseCalculationJSON,
  parseCalculationDraft,
  saveCalculationDraft,
  saveCalculationHistory,
  serializeCalculationDraft,
  serializeCalculationJSON,
  shouldConfirmDraftReplacement,
  STORAGE_KEY,
} from "../js/storage.js";
import { getProductPhotoPath } from "../js/product.js";

const sample = {
  schemaVersion: 1,
  usaha: { nama: "KOPI.PUSKOT", lokasi: "Banjarmasin", periode: "2027-01" },
  produk: {
    id: "kopsu-aren",
    nama: "Kopsu Aren",
    satuan: "Cup",
    foto: "assets/img/menu/kopsu-aren.jpg",
    hargaJual: 20000,
  },
  qtyProduksi: 600,
  bahan: [{ nama: "Kopi", qty: 18, satuan: "g", harga: 200 }],
  btkl: [{
    posisi: "Barista",
    jumlahPekerja: 1,
    tarifPerJam: 1800000,
    durasiJamAlokasi: 1,
  }],
  bop: [{
    namaBiaya: "Kemasan",
    kategori: "Bahan Penolong",
    modeAlokasi: "langsung",
    nominal: 900000,
    keterangan: "600 cup x Rp1.500",
  }],
};

const draftSample = {
  draftVersion: 1,
  productId: "kopsu-aren",
  dirty: true,
  fields: {
    businessName: "KOPI.PUSKOT",
    businessLocation: "Banjarmasin",
    businessPeriod: "2027-01",
    productName: "Kopsu Aren",
    productUnit: "Cup",
    productPrice: "20000",
    productionQuantity: "",
    targetMargin: "40",
  },
  rows: {
    materials: [{ name: "Biji kopi", quantity: "108", unit: "g", rate: "200" }],
    labor: [{
      name: "Barista",
      workers: "",
      hourlyRate: "",
      duration: "",
      conversionNote: "",
    }],
    overhead: [{
      name: "",
      category: "",
      mode: "",
      periodCost: "",
      basis: "",
      periodQuantity: "",
      sessionQuantity: "",
      directAmount: "",
      note: "",
    }],
  },
};

function createMemoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return values.get(key) ?? null;
    },
    setItem(key, value) {
      values.set(key, value);
    },
    removeItem(key) {
      values.delete(key);
    },
  };
}

test("JSON ekspor dapat diimpor kembali sebagai model versi 1", () => {
  const json = serializeCalculationJSON(sample);
  assert.deepEqual(parseCalculationJSON(json), sample);
});

test("normalisasi hanya mengambil field model yang diizinkan", () => {
  const imported = { ...sample, extra: "<script>no</script>" };
  const normalized = normalizeCalculationData(imported);
  assert.equal(Object.hasOwn(normalized, "extra"), false);
  assert.deepEqual(normalized, sample);
});

test("impor menolak skema, nilai biaya, dan path foto yang tidak valid", () => {
  assert.throws(
    () => parseCalculationJSON(JSON.stringify({ ...sample, schemaVersion: 2 })),
    /Skema JSON tidak didukung/,
  );
  assert.throws(
    () => normalizeCalculationData({
      ...sample,
      bahan: [{ nama: "Kopi", qty: 18, satuan: "g", harga: -1 }],
    }),
    /Harga bahan baku tidak valid/,
  );
  assert.throws(
    () => normalizeCalculationData({
      ...sample,
      produk: { ...sample.produk, foto: "https://example.invalid/image.jpg" },
    }),
    /Path foto produk tidak valid/,
  );
  assert.throws(
    () => normalizeCalculationData({
      ...sample,
      usaha: { ...sample.usaha, periode: "2027-13" },
    }),
    /Periode usaha tidak valid/,
  );
  assert.throws(
    () => normalizeCalculationData({
      ...sample,
      btkl: [{ nama: "Barista", jumlah: 1, satuan: "tahun", tarif: 100 }],
    }),
    /data lama memakai satuan tahun; konversi ke tarif per jam/,
  );
});

test("data BTKL lama per jam dimigrasikan dan satuan bulan ditolak jelas", () => {
  const hourly = normalizeCalculationData({
    ...sample,
    btkl: [{ nama: "Barista", jumlah: 2, satuan: "jam", tarif: 15000 }],
  });
  assert.deepEqual(hourly.btkl[0], {
    posisi: "Barista",
    jumlahPekerja: 1,
    tarifPerJam: 15000,
    durasiJamAlokasi: 2,
    catatanKonversi: "Data lama jam dikonversi dengan 1 pekerja.",
  });

  assert.throws(
    () => normalizeCalculationData({
      ...sample,
      btkl: [{ nama: "Barista", jumlah: 1, satuan: "bulan", tarif: 1800000 }],
    }),
    /data lama memakai satuan bulan; konversi ke tarif per jam sebelum memuat/,
  );
});

test("penyimpanan BOP mempertahankan alokasi dan mewajibkan keterangan langsung", () => {
  const allocation = normalizeCalculationData({
    ...sample,
    bop: [{
      namaBiaya: "Penyusutan mesin",
      kategori: "Tetap",
      modeAlokasi: "alokasi",
      totalBiayaPeriode: 900000,
      dasarAlokasi: "cup",
      jumlahDasarPeriode: 3000,
      jumlahDasarSesi: 100,
    }],
  });
  assert.equal(allocation.bop[0].totalBiayaPeriode / allocation.bop[0].jumlahDasarPeriode
    * allocation.bop[0].jumlahDasarSesi, 30000);

  assert.throws(
    () => normalizeCalculationData({
      ...sample,
      bop: [{
        namaBiaya: "Kemasan",
        kategori: "Bahan Penolong",
        modeAlokasi: "langsung",
        nominal: 120000,
        keterangan: "",
      }],
    }),
    /BOP baris 1: keterangan tidak valid/,
  );
});

test("BOP lama dikonversi ke nominal langsung dengan catatan migrasi", () => {
  const migrated = normalizeCalculationData({
    ...sample,
    bop: [{ nama: "Kemasan", jumlah: 100, tarif: 1200 }],
  });

  assert.deepEqual(migrated.bop[0], {
    namaBiaya: "Kemasan",
    kategori: "Variabel",
    modeAlokasi: "langsung",
    nominal: 120000,
    keterangan: "Data lama dikonversi sebagai nominal langsung.",
  });
});

test("penyimpanan mengharuskan biaya tiap komponen dan mengabaikan baris kosong total", () => {
  for (const [key, label] of [
    ["bahan", "BBB"],
    ["btkl", "BTKL"],
    ["bop", "BOP"],
  ]) {
    assert.throws(
      () => normalizeCalculationData({ ...sample, [key]: [] }),
      new RegExp(`${label}: minimal satu baris`),
    );
  }

  assert.throws(
    () => normalizeCalculationData({
      ...sample,
      bahan: [{ nama: "", qty: "", satuan: "", harga: "" }],
    }),
    /BBB: minimal satu baris/,
  );
});

test("penyimpanan menolak BBB tanpa satuan dengan nomor baris", () => {
  assert.throws(
    () => normalizeCalculationData({
      ...sample,
      bahan: [{ nama: "Kopi", qty: 1, satuan: "", harga: 100 }],
    }),
    /BBB baris 1: satuan belum diisi/,
  );
});

test("impor menolak JSON yang melewati batas ukuran", () => {
  assert.throws(
    () => parseCalculationJSON(" ".repeat(1_000_001)),
    /Ukuran berkas JSON melebihi batas/,
  );
});

test("CSV mengamankan sel formula dan mengutip teks berseparator", () => {
  const formulaNames = ["=SUM(1)", "+SUM(1)", "-SUM(1)", "@SUM(1)", " =SUM(1)"];
  const data = { ...sample, bahan: formulaNames.map((nama) => ({
    nama,
    qty: 1,
    satuan: "g, halus",
    harga: 10,
  })) };
  const csv = createCalculationCSV(data);
  for (const name of formulaNames) {
    assert.ok(csv.includes(`'${name.trim()}`));
  }
  assert.match(csv, /"g, halus"/);
  assert.match(csv, /BBB/);
  assert.match(csv, /BTKL/);
  assert.match(csv, /BOP/);
});

test("CSV ekspor mencantumkan ringkasan biaya dan hasil", () => {
  const csv = createCalculationCSV(sample);

  assert.match(csv, /RINGKASAN/);
  assert.match(csv, /Total Biaya Produksi/);
  assert.match(csv, /HPP per Unit/);
  assert.match(csv, /Margin %/);
  assert.match(csv, /RINCIAN BIAYA/);
});

test("CSV ringkasan membulatkan margin sesuai presisi tabel laporan", () => {
  const record = {
    ...sample,
    qtyProduksi: 100,
    bahan: [
      { nama: "Biji kopi", qty: 1800, satuan: "g", harga: 180 },
      { nama: "Susu UHT", qty: 12000, satuan: "ml", harga: 20 },
      { nama: "Gula aren cair", qty: 2000, satuan: "ml", harga: 60 },
      { nama: "Es kristal", qty: 10000, satuan: "g", harga: 2 },
    ],
    btkl: [{
      posisi: "Barista",
      jumlahPekerja: 2,
      tarifPerJam: 15000,
      durasiJamAlokasi: 2,
    }],
    bop: [{
      namaBiaya: "Biaya langsung",
      kategori: "Variabel",
      modeAlokasi: "langsung",
      nominal: 200000,
      keterangan: "Biaya uji",
    }],
  };
  const csv = createCalculationCSV(record);

  assert.match(csv, /"964000","9640","20000","51\.80"/);
  assert.doesNotMatch(csv, /51\.800000000000004/);
});

test("riwayat melewati record rusak dan melaporkan jumlahnya", async () => {
  const { loadCalculationHistoryWithStatus } = await import("../js/storage.js");
  const storage = createMemoryStorage({
    [STORAGE_KEY]: JSON.stringify([
      { ...sample, savedAt: "2026-12-23T08:00:00.000Z" },
      { ...sample, schemaVersion: 99, savedAt: "2026-12-23T09:00:00.000Z" },
    ]),
  });
  const result = loadCalculationHistoryWithStatus(storage);

  assert.equal(result.records.length, 1);
  assert.equal(result.skippedCount, 1);
});

test("hapus satu record mempertahankan record valid lain dan menghitung yang rusak", async () => {
  const { deleteCalculationHistoryRecord, loadCalculationHistoryWithStatus } =
    await import("../js/storage.js");
  const first = { ...sample, savedAt: "2026-12-23T08:00:00.000Z" };
  const second = { ...sample, savedAt: "2026-12-23T09:00:00.000Z" };
  const storage = createMemoryStorage({
    [STORAGE_KEY]: JSON.stringify([first, { schemaVersion: 99 }, second]),
  });

  const result = deleteCalculationHistoryRecord(first, storage);
  assert.equal(result.records.length, 1);
  assert.equal(result.records[0].savedAt, second.savedAt);
  assert.equal(result.skippedCount, 1);
  assert.equal(loadCalculationHistoryWithStatus(storage).records.length, 1);
});

test("riwayat menyimpan snapshot bertanggal terbaru dan memuatnya kembali", () => {
  const storage = createMemoryStorage();
  const first = saveCalculationHistory(sample, storage, "2026-12-23T08:00:00.000Z");
  const second = saveCalculationHistory(sample, storage, "2026-12-23T09:00:00.000Z");
  const loaded = loadCalculationHistory(storage);

  assert.equal(first[0].savedAt, "2026-12-23T08:00:00.000Z");
  assert.equal(second[0].savedAt, "2026-12-23T09:00:00.000Z");
  assert.equal(loaded.length, 2);
  assert.equal(loaded[0].usaha.nama, "KOPI.PUSKOT");
  assert.equal(loaded[0].savedAt, "2026-12-23T09:00:00.000Z");
});

test("riwayat yang rusak atau tidak dapat dibaca menghasilkan galat yang jelas", () => {
  assert.throws(
    () => loadCalculationHistory({
      getItem() {
        return "{";
      },
    }),
    /Data riwayat rusak dan tidak dapat dibaca/,
  );
  assert.throws(
    () => loadCalculationHistory({
      getItem() {
        throw new Error("blocked");
      },
    }),
    /Riwayat tidak dapat dibaca dari penyimpanan perangkat/,
  );
});

test("storage yang gagal menulis menghasilkan galat yang dapat ditampilkan", () => {
  const storage = {
    getItem() {
      return null;
    },
    setItem() {
      throw new Error("quota");
    },
  };

  assert.throws(
    () => saveCalculationHistory(sample, storage, "2026-12-23T08:00:00.000Z"),
    /Riwayat penuh atau tidak dapat disimpan/,
  );
});

test("draft mempertahankan isian mentah yang belum lengkap", () => {
  const serialized = serializeCalculationDraft(draftSample);
  assert.deepEqual(parseCalculationDraft(serialized), draftSample);
});

test("draft menolak versi dan tipe field yang tidak didukung", () => {
  assert.throws(
    () => parseCalculationDraft(JSON.stringify({ ...draftSample, draftVersion: 2 })),
    /Versi draft kalkulator tidak didukung/,
  );
  assert.throws(
    () => serializeCalculationDraft({
      ...draftSample,
      fields: { ...draftSample.fields, productPrice: 20000 },
    }),
    /Nilai draft productPrice tidak valid/,
  );
});

test("draft dapat disimpan, dimuat, dan dihapus dari penyimpanan sesi", () => {
  const storage = createMemoryStorage();
  saveCalculationDraft(draftSample, storage);
  assert.deepEqual(loadCalculationDraft(storage), draftSample);
  clearCalculationDraft(storage);
  assert.equal(loadCalculationDraft(storage), null);
});

test("pergantian produk hanya meminta konfirmasi jika draft berbeda dan belum disimpan", () => {
  assert.equal(shouldConfirmDraftReplacement(draftSample, "americano-ice"), true);
  assert.equal(shouldConfirmDraftReplacement(draftSample, "kopsu-aren"), false);
  assert.equal(shouldConfirmDraftReplacement({ ...draftSample, dirty: false }, "americano-ice"), false);
  assert.equal(shouldConfirmDraftReplacement(null, "americano-ice"), false);
});

test("empat produk memiliki path foto kalkulator yang sesuai", () => {
  assert.equal(getProductPhotoPath("kopsu-aren"), "assets/img/menu/kopsu-aren.jpg");
  assert.equal(getProductPhotoPath("americano-ice"), "assets/img/menu/americano-ice.jpg");
  assert.equal(getProductPhotoPath("red-velvet-milkshake"), "assets/img/menu/red-velvet-milkshake.jpg");
  assert.equal(getProductPhotoPath("rice-bowl-chicken-cheese"), "assets/img/menu/rice-bowl-chicken-cheese.jpg");
  assert.equal(getProductPhotoPath("produk-tidak-ada"), null);
});

test("galat penyimpanan draft ditampilkan dengan jelas", () => {
  assert.throws(
    () => loadCalculationDraft({
      getItem() {
        throw new Error("blocked");
      },
    }),
    /Draft tidak dapat dibaca dari penyimpanan sesi/,
  );
  assert.throws(
    () => saveCalculationDraft(draftSample, {
      setItem() {
        throw new Error("quota");
      },
    }),
    /Draft tidak dapat disimpan ke penyimpanan sesi/,
  );
});
