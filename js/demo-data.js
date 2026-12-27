import { getProductPhotoPath } from "./product.js";

export const DEMO_PERIOD = "2027-01";

const DEFAULT_BUSINESS = {
  nama: "Kopi Pusat Kota (Puskot)",
  lokasi: "Gatot Subroto VI, Jl. Ketumbar No. 9, Kel. Kuripan, Kec. Banjarmasin Timur, Kota Banjarmasin, Kalimantan Selatan 70238",
};

const BASIS_UNIT = "Total unit semua menu periode ini";
const BASIS_BOWL = "Total bowl makanan periode ini";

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

const CUP_OVERHEAD = [
  direct("Cup, lid & sedotan", "Bahan Penolong", 156000, "120 cup x Rp1.300"),
  allocated("Listrik mesin espresso & grinder", "Variabel", 660000, BASIS_UNIT, 3000, 120),
  allocated("Penyusutan mesin espresso & grinder", "Tetap", 900000, BASIS_UNIT, 3000, 120),
  allocated("Air & bahan pembersih", "Variabel", 300000, BASIS_UNIT, 3000, 120),
  allocated("Penyusutan peralatan pendukung", "Tetap", 600000, BASIS_UNIT, 3000, 120),
];

const DEMO_DEFINITIONS = {
  "kopsu-aren": {
    produk: {
      id: "kopsu-aren",
      nama: "Kopsu Aren",
      satuan: "Cup",
      foto: getProductPhotoPath("kopsu-aren"),
      hargaJual: 20000,
    },
    qtyProduksi: 120,
    bahan: [
      { nama: "Biji kopi (blend espresso)", qty: 2160, satuan: "gram", harga: 200 },
      { nama: "Susu UHT", qty: 14400, satuan: "ml", harga: 22 },
      { nama: "Gula aren cair", qty: 2400, satuan: "ml", harga: 65 },
      { nama: "Es kristal", qty: 12000, satuan: "gram", harga: 2 },
    ],
    btkl: [{
      posisi: "Barista",
      jumlahPekerja: 2,
      tarifPerJam: 16000,
      durasiJamAlokasi: 2.5,
      catatanKonversi: "Tarif dari gaji simulasi Rp2.560.000/bulan / 160 jam",
    }],
    bop: CUP_OVERHEAD,
  },
  "americano-ice": {
    produk: {
      id: "americano-ice",
      nama: "Americano Ice",
      satuan: "Cup",
      foto: getProductPhotoPath("americano-ice"),
      hargaJual: 20000,
    },
    qtyProduksi: 120,
    bahan: [
      { nama: "Biji kopi (blend espresso)", qty: 2040, satuan: "gram", harga: 200 },
      { nama: "Air mineral", qty: 24000, satuan: "ml", harga: 1.5 },
      { nama: "Es kristal", qty: 12000, satuan: "gram", harga: 2 },
    ],
    btkl: [{
      posisi: "Barista",
      jumlahPekerja: 2,
      tarifPerJam: 16000,
      durasiJamAlokasi: 1.75,
      catatanKonversi: "Tarif dari gaji simulasi Rp2.560.000/bulan / 160 jam",
    }],
    bop: CUP_OVERHEAD,
  },
  "red-velvet-milkshake": {
    produk: {
      id: "red-velvet-milkshake",
      nama: "Red Velvet Milkshake",
      satuan: "Cup",
      foto: getProductPhotoPath("red-velvet-milkshake"),
      hargaJual: 15000,
    },
    qtyProduksi: 100,
    bahan: [
      { nama: "Powder red velvet", qty: 2000, satuan: "gram", harga: 100 },
      { nama: "Susu UHT", qty: 12000, satuan: "ml", harga: 22 },
      { nama: "Es krim vanilla", qty: 4000, satuan: "gram", harga: 50 },
      { nama: "Susu kental manis", qty: 1000, satuan: "ml", harga: 45 },
      { nama: "Taburan bubuk red velvet", qty: 500, satuan: "gram", harga: 100 },
      { nama: "Es kristal", qty: 8000, satuan: "gram", harga: 2 },
    ],
    btkl: [{
      posisi: "Barista",
      jumlahPekerja: 2,
      tarifPerJam: 16000,
      durasiJamAlokasi: 2,
      catatanKonversi: "Tarif dari gaji simulasi Rp2.560.000/bulan / 160 jam",
    }],
    bop: [
      direct("Cup, lid & sedotan", "Bahan Penolong", 130000, "100 cup x Rp1.300"),
      allocated("Listrik blender", "Variabel", 165000, BASIS_UNIT, 3000, 100),
      allocated("Penyusutan blender & freezer", "Tetap", 495000, BASIS_UNIT, 3000, 100),
      allocated("Air & bahan pembersih", "Variabel", 300000, BASIS_UNIT, 3000, 100),
      allocated("Penyusutan peralatan pendukung", "Tetap", 600000, BASIS_UNIT, 3000, 100),
    ],
  },
  "rice-bowl-chicken-cheese": {
    produk: {
      id: "rice-bowl-chicken-cheese",
      nama: "Rice Bowl Chicken Cheese",
      satuan: "Bowl",
      foto: getProductPhotoPath("rice-bowl-chicken-cheese"),
      hargaJual: 22000,
    },
    qtyProduksi: 60,
    bahan: [
      { nama: "Beras", qty: 3600, satuan: "gram", harga: 16 },
      { nama: "Ayam fillet", qty: 3600, satuan: "gram", harga: 50 },
      { nama: "Tepung bumbu", qty: 900, satuan: "gram", harga: 28 },
      { nama: "Saus keju", qty: 1200, satuan: "gram", harga: 88 },
      { nama: "Kentang goreng beku", qty: 1800, satuan: "gram", harga: 38 },
      { nama: "Coleslaw (kol, wortel, mayo)", qty: 1500, satuan: "gram", harga: 30 },
      { nama: "Selada", qty: 600, satuan: "gram", harga: 32 },
      { nama: "Cabai & wijen (garnish)", qty: 240, satuan: "gram", harga: 55 },
      { nama: "Minyak goreng", qty: 900, satuan: "ml", harga: 22 },
      { nama: "Bumbu marinasi & bawang", qty: 600, satuan: "gram", harga: 33 },
    ],
    btkl: [{
      posisi: "Koki",
      jumlahPekerja: 1,
      tarifPerJam: 19000,
      durasiJamAlokasi: 2.5,
      catatanKonversi: "Tarif dari gaji simulasi Rp3.040.000/bulan / 160 jam",
    }],
    bop: [
      direct("Bowl kemasan & sendok", "Bahan Penolong", 78000, "60 bowl x Rp1.300"),
      allocated("Gas LPG dapur", "Variabel", 330000, BASIS_BOWL, 500, 60),
      allocated("Listrik rice cooker", "Variabel", 165000, BASIS_UNIT, 3000, 60),
      allocated("Penyusutan kompor & freezer", "Tetap", 495000, BASIS_UNIT, 3000, 60),
      allocated("Air & bahan pembersih", "Variabel", 300000, BASIS_UNIT, 3000, 60),
      allocated("Penyusutan peralatan pendukung", "Tetap", 600000, BASIS_UNIT, 3000, 60),
    ],
  },
};

export const DEMO_PRODUCT_IDS = Object.freeze(Object.keys(DEMO_DEFINITIONS));

function cloneRow(row) {
  return { ...row };
}

export function getDemoCalculation(productId, business = {}) {
  const definition = DEMO_DEFINITIONS[productId];
  if (!definition) {
    throw new Error("Data demo untuk produk ini tidak tersedia.");
  }

  return {
    schemaVersion: 1,
    usaha: {
      nama: business.nama ?? DEFAULT_BUSINESS.nama,
      lokasi: business.lokasi ?? DEFAULT_BUSINESS.lokasi,
      periode: DEMO_PERIOD,
    },
    produk: {
      ...definition.produk,
      foto: getProductPhotoPath(definition.produk.id),
    },
    qtyProduksi: definition.qtyProduksi,
    bahan: definition.bahan.map(cloneRow),
    btkl: definition.btkl.map(cloneRow),
    bop: definition.bop.map(cloneRow),
  };
}

export function getDemoNotificationMessage(productIdOrName) {
  const definition = DEMO_DEFINITIONS[productIdOrName];
  const name = definition ? definition.produk.nama : String(productIdOrName);
  return `Data Demo Menu ${name} berhasil dimuat`;
}

export function shouldConfirmDemoReplacement(dirty) {
  return Boolean(dirty);
}
