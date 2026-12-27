import {
  loadCalculationHistoryWithStatus,
  normalizeCalculationData,
  STORAGE_KEY,
} from "./storage.js";

export const SEED_STORAGE_KEY = "puskot.hpp.seeded.v1";

const BUSINESS = {
  nama: "Kopi Pusat Kota (Puskot)",
  lokasi: "Gatot Subroto VI, Jl. Ketumbar No. 9, Kel. Kuripan, Kec. Banjarmasin Timur, Kota Banjarmasin, Kalimantan Selatan 70238",
  periode: "2026-12",
};

const direct = (namaBiaya, kategori, nominal, keterangan) => ({
  namaBiaya,
  kategori,
  modeAlokasi: "langsung",
  nominal,
  keterangan,
});

const allocated = (
  namaBiaya,
  kategori,
  totalBiayaPeriode,
  dasarAlokasi,
  jumlahDasarPeriode,
  jumlahDasarSesi,
) => ({
  namaBiaya,
  kategori,
  modeAlokasi: "alokasi",
  totalBiayaPeriode,
  dasarAlokasi,
  jumlahDasarPeriode,
  jumlahDasarSesi,
});

const SAMPLE_CALCULATIONS = [
  {
    schemaVersion: 1,
    usaha: BUSINESS,
    produk: {
      id: "kopsu-aren",
      nama: "Kopsu Aren",
      satuan: "Cup",
      foto: "assets/img/menu/kopsu-aren.jpg",
      hargaJual: 20000,
    },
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
    bop: [
      direct("Cup/lid/sedotan", "Bahan Penolong", 120000, "100 cup x Rp1.200"),
      allocated("Listrik mesin espresso", "Variabel", 600000, "cup", 3000, 100),
      allocated("Penyusutan mesin espresso", "Tetap", 900000, "cup", 3000, 100),
      direct("Air & pembersih", "Variabel", 10000, "Estimasi pemakaian sesi produksi"),
      direct("Penyusutan peralatan pendukung", "Tetap", 20000, "Estimasi alokasi sesi produksi"),
    ],
    savedAt: "2026-12-31T08:00:00.000Z",
  },
  {
    schemaVersion: 1,
    usaha: BUSINESS,
    produk: {
      id: "americano-ice",
      nama: "Americano Ice",
      satuan: "Cup",
      foto: "assets/img/menu/americano-ice.jpg",
      hargaJual: 20000,
    },
    qtyProduksi: 100,
    bahan: [
      { nama: "Biji kopi", qty: 1700, satuan: "g", harga: 180 },
      { nama: "Air mineral", qty: 20000, satuan: "ml", harga: 1.5 },
      { nama: "Es kristal", qty: 10000, satuan: "g", harga: 2 },
    ],
    btkl: [{
      posisi: "Barista",
      jumlahPekerja: 2,
      tarifPerJam: 15000,
      durasiJamAlokasi: 1.5,
    }],
    bop: [
      direct("Cup/lid/sedotan", "Bahan Penolong", 120000, "100 cup x Rp1.200"),
      allocated("Listrik mesin espresso", "Variabel", 600000, "cup", 3000, 100),
      allocated("Penyusutan mesin espresso", "Tetap", 900000, "cup", 3000, 100),
      direct("Air & pembersih", "Variabel", 10000, "Estimasi pemakaian sesi produksi"),
      direct("Penyusutan peralatan pendukung", "Tetap", 20000, "Estimasi alokasi sesi produksi"),
    ],
    savedAt: "2026-12-31T08:01:00.000Z",
  },
  {
    schemaVersion: 1,
    usaha: BUSINESS,
    produk: {
      id: "red-velvet-milkshake",
      nama: "Red Velvet Milkshake",
      satuan: "Cup",
      foto: "assets/img/menu/red-velvet-milkshake.jpg",
      hargaJual: 15000,
    },
    qtyProduksi: 100,
    bahan: [
      { nama: "Powder red velvet", qty: 2000, satuan: "g", harga: 90 },
      { nama: "Susu UHT", qty: 12000, satuan: "ml", harga: 20 },
      { nama: "Es krim vanilla", qty: 4000, satuan: "g", harga: 45 },
      { nama: "Susu kental manis", qty: 1000, satuan: "ml", harga: 40 },
      { nama: "Taburan bubuk red velvet", qty: 500, satuan: "g", harga: 90 },
      { nama: "Es kristal", qty: 8000, satuan: "g", harga: 2 },
    ],
    btkl: [{
      posisi: "Barista",
      jumlahPekerja: 2,
      tarifPerJam: 15000,
      durasiJamAlokasi: 2,
    }],
    bop: [
      direct("Cup/lid/sedotan", "Bahan Penolong", 120000, "100 cup x Rp1.200"),
      allocated("Listrik blender", "Variabel", 150000, "cup", 3000, 100),
      allocated("Penyusutan blender & freezer", "Tetap", 450000, "cup", 3000, 100),
      direct("Air & pembersih", "Variabel", 10000, "Estimasi pemakaian sesi produksi"),
      direct("Peralatan pendukung", "Tetap", 20000, "Estimasi alokasi sesi produksi"),
    ],
    savedAt: "2026-12-31T08:02:00.000Z",
  },
  {
    schemaVersion: 1,
    usaha: BUSINESS,
    produk: {
      id: "rice-bowl-chicken-cheese",
      nama: "Rice Bowl Chicken Cheese",
      satuan: "Bowl",
      foto: "assets/img/menu/rice-bowl-chicken-cheese.jpg",
      hargaJual: 22000,
    },
    qtyProduksi: 50,
    bahan: [
      { nama: "Beras", qty: 3000, satuan: "g", harga: 15 },
      { nama: "Ayam fillet", qty: 3000, satuan: "g", harga: 45 },
      { nama: "Tepung bumbu", qty: 750, satuan: "g", harga: 25 },
      { nama: "Saus keju", qty: 1000, satuan: "g", harga: 80 },
      { nama: "Kentang goreng beku", qty: 1500, satuan: "g", harga: 35 },
      { nama: "Coleslaw", qty: 1250, satuan: "g", harga: 28 },
      { nama: "Selada", qty: 500, satuan: "g", harga: 30 },
      { nama: "Cabai & wijen", qty: 200, satuan: "g", harga: 50 },
      { nama: "Minyak goreng", qty: 750, satuan: "ml", harga: 20 },
      { nama: "Bumbu marinasi", qty: 500, satuan: "g", harga: 30 },
    ],
    btkl: [{
      posisi: "Koki",
      jumlahPekerja: 1,
      tarifPerJam: 17500,
      durasiJamAlokasi: 2,
    }],
    bop: [
      direct("Bowl kemasan & sendok", "Bahan Penolong", 60000, "50 bowl x Rp1.200"),
      allocated("Gas LPG", "Variabel", 300000, "bowl", 500, 50),
      allocated("Listrik rice cooker", "Variabel", 150000, "bowl", 3000, 50),
      allocated("Penyusutan kompor & freezer", "Tetap", 450000, "bowl", 3000, 50),
      direct("Air & pembersih", "Variabel", 5000, "Estimasi pemakaian sesi produksi"),
      direct("Peralatan pendukung", "Tetap", 10000, "Estimasi alokasi sesi produksi"),
    ],
    savedAt: "2026-12-31T08:03:00.000Z",
  },
];

function persistSamples(storage) {
  const records = SAMPLE_CALCULATIONS.map(({ savedAt, ...data }) => ({
    ...normalizeCalculationData(data),
    savedAt,
  }));
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    throw new Error("Data contoh tidak dapat disimpan ke riwayat perangkat.");
  }
  return records;
}

function markSeeded(storage) {
  try {
    storage.setItem(SEED_STORAGE_KEY, "true");
  } catch {
    throw new Error("Status pemuatan data contoh tidak dapat disimpan.");
  }
}

export function seedSampleHistory(storage = globalThis.localStorage) {
  let rawSeeded;
  try {
    rawSeeded = storage.getItem(SEED_STORAGE_KEY);
  } catch {
    throw new Error("Status data contoh tidak dapat dibaca.");
  }
  const { records, skippedCount } = loadCalculationHistoryWithStatus(storage);
  if (records.length > 0) {
    return { history: records, seeded: false, skippedCount };
  }
  if (skippedCount > 0) {
    return { history: [], seeded: false, skippedCount };
  }
  if (rawSeeded === "true") {
    return { history: [], seeded: false, skippedCount: 0 };
  }

  const samples = persistSamples(storage);
  markSeeded(storage);
  return { history: samples, seeded: true, skippedCount: 0 };
}

export function reloadSampleHistory(storage = globalThis.localStorage) {
  const samples = persistSamples(storage);
  markSeeded(storage);
  return samples;
}
