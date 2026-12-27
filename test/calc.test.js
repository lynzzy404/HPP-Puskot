import test from "node:test";
import assert from "node:assert/strict";

import {
  calculateReceipt,
  calculateProduct,
  calculatePriceForMargin,
  calculateDepreciation,
  calculateCostLine,
  validateCost,
  validateQuantity,
} from "../js/calc.js";

const closeTo = (actual, expected, epsilon = 0.01) => {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `diharapkan mendekati ${expected}, diterima ${actual}`,
  );
};

test("Kopsu Aren menghasilkan HPP dan margin sesuai kasus uji", () => {
  const result = calculateProduct({
    qty: 600,
    bbb: 4320000,
    btkl: 1800000,
    bop: 1500000,
    sellingPrice: 20000,
  });

  assert.equal(result.valid, true);
  assert.equal(result.bbb, 4320000);
  assert.equal(result.btkl, 1800000);
  assert.equal(result.bop, 1500000);
  assert.equal(result.total, 7620000);
  assert.equal(result.hpp, 12700);
  closeTo(result.margin, 36.5);
});

test("Americano Ice menghasilkan HPP dan margin sesuai kasus uji", () => {
  const result = calculateProduct({
    qty: 300,
    bbb: 1140000,
    btkl: 900000,
    bop: 750000,
    sellingPrice: 20000,
  });

  assert.equal(result.valid, true);
  assert.equal(result.hpp, 9300);
  closeTo(result.margin, 53.5);
});

test("Red Velvet menghasilkan HPP dan margin sesuai kasus uji", () => {
  const result = calculateProduct({
    qty: 240,
    bbb: 1800000,
    btkl: 720000,
    bop: 600000,
    sellingPrice: 15000,
  });

  assert.equal(result.valid, true);
  assert.equal(result.total, 3120000);
  assert.equal(result.hpp, 13000);
  closeTo(result.margin, 13.33);
});

test("Rice Bowl menghasilkan HPP dan margin sesuai kasus uji", () => {
  const result = calculateProduct({
    qty: 360,
    bbb: 3600000,
    btkl: 1080000,
    bop: 1080000,
    sellingPrice: 22000,
  });

  assert.equal(result.valid, true);
  assert.equal(result.total, 5760000);
  assert.equal(result.hpp, 16000);
  closeTo(result.margin, 27.27);
});

test("qty tidak boleh kosong, nol, negatif, atau pecahan", () => {
  for (const qty of ["", 0, -1, 1.5, null]) {
    assert.equal(validateQuantity(qty).valid, false);
  }
  assert.equal(validateQuantity(600).valid, true);
});

test("biaya negatif atau bukan angka ditolak", () => {
  assert.equal(validateCost(-1).valid, false);
  assert.equal(validateCost("abc").valid, false);
  assert.equal(validateCost(0).valid, true);
  assert.equal(validateCost(1500).valid, true);
});

test("subtotal biaya menghitung jumlah dikali tarif dan menangani baris kosong", () => {
  assert.deepEqual(calculateCostLine("2.5", "1200"), {
    status: "valid",
    subtotal: 3000,
  });
  assert.deepEqual(calculateCostLine("", ""), {
    status: "empty",
    subtotal: 0,
  });
  assert.equal(calculateCostLine("2", "").status, "incomplete");
  assert.equal(calculateCostLine("-2", "100").status, "invalid");
  assert.equal(calculateCostLine("1", "bukan angka").status, "invalid");
  assert.equal(calculateCostLine("1e308", "1e308").status, "invalid");
});

test("TBP nol menghasilkan komposisi nol tanpa pembagian tak terdefinisi", () => {
  const result = calculateProduct({
    qty: 1,
    bbb: 0,
    btkl: 0,
    bop: 0,
    sellingPrice: 1000,
  });

  assert.equal(result.valid, true);
  assert.equal(result.hpp, 0);
  assert.equal(result.composition.bbb, 0);
  assert.equal(result.composition.btkl, 0);
  assert.equal(result.composition.bop, 0);
  assert.equal(result.margin, 100);
});

test("target margin 40 persen menghasilkan Rp21666.67 dan saran Rp22000", () => {
  closeTo(calculatePriceForMargin(13000, 40).exact, 21666.67);
  assert.equal(calculatePriceForMargin(13000, 40).suggested, 22000);
});

test("penyusutan bulanan dihitung dari harga alat, nilai sisa, dan umur", () => {
  assert.equal(calculateDepreciation(12000000, 0, 24), 500000);
});

test("struk menghitung total, komposisi, HPP, dan margin untuk empat menu", () => {
  const cases = [
    { qty: 600, bbb: 4320000, btkl: 1800000, bop: 1500000, sellingPrice: 20000, hpp: 12700 },
    { qty: 300, bbb: 1140000, btkl: 900000, bop: 750000, sellingPrice: 20000, hpp: 9300 },
    { qty: 240, bbb: 1800000, btkl: 720000, bop: 600000, sellingPrice: 15000, hpp: 13000 },
    { qty: 360, bbb: 3600000, btkl: 1080000, bop: 1080000, sellingPrice: 22000, hpp: 16000 },
  ];

  for (const { qty, bbb, btkl, bop, sellingPrice, hpp } of cases) {
    const receipt = calculateReceipt({
      qty,
      materials: [{ nama: "Bahan", qty: 1, satuan: "g", harga: bbb }],
      labor: [{ nama: "Tenaga kerja", jumlah: 1, satuan: "jam", tarif: btkl }],
      overhead: [{ nama: "Overhead", jumlah: 1, tarif: bop }],
      sellingPrice,
      targetMargin: 40,
    });

    assert.equal(receipt.valid, true);
    assert.equal(receipt.hpp, hpp);
    closeTo(
      receipt.composition.bbb + receipt.composition.btkl + receipt.composition.bop,
      100,
    );
  }
});

test("struk menolak komponen biaya yang tidak memiliki baris valid", () => {
  const validInputs = {
    qty: 100,
    materials: [{ nama: "Kopi", qty: 1, satuan: "g", harga: 0 }],
    labor: [{ nama: "Barista", jumlah: 1, satuan: "jam", tarif: 0 }],
    overhead: [{ nama: "Listrik", jumlah: 1, tarif: 0 }],
    sellingPrice: 20000,
    targetMargin: 40,
  };

  for (const [key, label] of [
    ["materials", "BBB"],
    ["labor", "BTKL"],
    ["overhead", "BOP"],
  ]) {
    const receipt = calculateReceipt({ ...validInputs, [key]: [] });
    assert.equal(receipt.valid, false);
    assert.match(receipt.message, new RegExp(label));
  }
});

test("struk menolak baris BBB tanpa satuan dengan identitas baris", () => {
  const receipt = calculateReceipt({
    qty: 100,
    materials: [{ nama: "Kopi", qty: 1, harga: 100 }],
    labor: [{ nama: "Barista", jumlah: 1, satuan: "jam", tarif: 0 }],
    overhead: [{ nama: "Listrik", jumlah: 1, tarif: 0 }],
    sellingPrice: 20000,
    targetMargin: 40,
  });

  assert.equal(receipt.valid, false);
  assert.match(receipt.message, /BBB baris 1: satuan belum diisi/);
});

test("BTKL mengalokasikan pekerja berdasarkan tarif per jam dan durasi sesi", async () => {
  const { calculateBTKL } = await import("../js/calc.js");
  assert.equal(calculateBTKL([{
    posisi: "Barista",
    jumlahPekerja: 2,
    tarifPerJam: 15000,
    durasiJamAlokasi: 2,
  }]), 60000);
});

test("BOP alokasi menghitung tarif periode dikali dasar sesi", async () => {
  const { calculateBOP } = await import("../js/calc.js");
  assert.equal(calculateBOP([{
    namaBiaya: "Penyusutan mesin",
    kategori: "Tetap",
    modeAlokasi: "alokasi",
    totalBiayaPeriode: 900000,
    dasarAlokasi: "cup",
    jumlahDasarPeriode: 3000,
    jumlahDasarSesi: 100,
  }]), 30000);
});

test("BOP langsung tanpa keterangan ditolak secara spesifik", () => {
  const receipt = calculateReceipt({
    qty: 100,
    materials: [{ nama: "Bahan", qty: 1, satuan: "g", harga: 1 }],
    labor: [{
      posisi: "Barista",
      jumlahPekerja: 1,
      tarifPerJam: 0,
      durasiJamAlokasi: 1,
    }],
    overhead: [{
      namaBiaya: "Kemasan",
      kategori: "Bahan Penolong",
      modeAlokasi: "langsung",
      nominal: 120000,
      keterangan: "",
    }],
    sellingPrice: 20000,
    targetMargin: 40,
  });

  assert.equal(receipt.valid, false);
  assert.match(receipt.message, /BOP baris 1: keterangan wajib diisi/);
});

test("struk memberi saran Rp22000 untuk Red Velvet dengan target margin 40 persen", () => {
  const receipt = calculateReceipt({
    qty: 240,
    materials: [{ nama: "Bahan", qty: 1, satuan: "g", harga: 1800000 }],
    labor: [{ nama: "Tenaga kerja", jumlah: 1, satuan: "jam", tarif: 720000 }],
    overhead: [{ nama: "Overhead", jumlah: 1, tarif: 600000 }],
    sellingPrice: 15000,
    targetMargin: 40,
  });

  closeTo(receipt.priceSimulation.exact, 21666.67);
  assert.equal(receipt.priceSimulation.suggested, 22000);
});

test("struk tidak menghasilkan harga simulasi tak hingga", () => {
  const receipt = calculateReceipt({
    qty: 1,
    materials: [{ nama: "Bahan", qty: 1, satuan: "g", harga: 1e308 }],
    labor: [{ nama: "Tenaga kerja", jumlah: 1, satuan: "jam", tarif: 0 }],
    overhead: [{ nama: "Overhead", jumlah: 1, tarif: 0 }],
    sellingPrice: 1e308,
    targetMargin: 99.99,
  });

  assert.equal(receipt.valid, true);
  assert.equal(receipt.simulationValid, false);
  assert.equal(receipt.priceSimulation, null);
});
