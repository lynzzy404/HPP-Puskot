import test from "node:test";
import assert from "node:assert/strict";

import { calculateReceipt } from "../js/calc.js";
import {
  loadCalculationHistory,
  STORAGE_KEY,
} from "../js/storage.js";
import {
  reloadSampleHistory,
  seedSampleHistory,
} from "../js/seeder.js";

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

test("riwayat kosong diisi empat simulasi Desember 2026 dengan hasil wajib", () => {
  const storage = createMemoryStorage();
  const result = seedSampleHistory(storage);
  const expected = [
    ["kopsu-aren", 9640, 51.8],
    ["americano-ice", 6010, 69.95],
    ["red-velvet-milkshake", 9310, 37.93],
    ["rice-bowl-chicken-cheese", 11425, 48.07],
  ];

  assert.equal(result.seeded, true);
  assert.equal(result.history.length, 4);
  for (const [index, [productId, hpp, margin]] of expected.entries()) {
    const record = result.history[index];
    const calculation = calculateReceipt({
      qty: record.qtyProduksi,
      materials: record.bahan,
      labor: record.btkl,
      overhead: record.bop,
      sellingPrice: record.produk.hargaJual,
      targetMargin: 40,
    });
    assert.equal(record.produk.id, productId);
    assert.match(record.savedAt, /^2026-12-/);
    assert.equal(calculation.hpp, hpp);
    assert.ok(Math.abs(calculation.margin - margin) < 0.005);
  }
});

test("seeder tidak menggandakan atau menimpa riwayat ketika halaman dibuka ulang", () => {
  const storage = createMemoryStorage();
  seedSampleHistory(storage);
  const second = seedSampleHistory(storage);

  assert.equal(second.seeded, false);
  assert.equal(loadCalculationHistory(storage).length, 4);
});

test("seeder mempertahankan data user dan muat ulang contoh mengganti setelah konfirmasi UI", () => {
  const existing = {
    schemaVersion: 1,
    usaha: { nama: "Usaha saya", lokasi: "Banjarmasin", periode: "2026-12" },
    produk: {
      id: "kopsu-aren",
      nama: "Menu user",
      satuan: "Cup",
      foto: "assets/img/menu/kopsu-aren.jpg",
      hargaJual: 20000,
    },
    qtyProduksi: 10,
    bahan: [{ nama: "Kopi", qty: 1, satuan: "g", harga: 1 }],
    btkl: [{ posisi: "Barista", jumlahPekerja: 1, tarifPerJam: 1, durasiJamAlokasi: 1 }],
    bop: [{
      namaBiaya: "Kemasan",
      kategori: "Bahan Penolong",
      modeAlokasi: "langsung",
      nominal: 1,
      keterangan: "Sesi",
    }],
    savedAt: "2026-12-20T08:00:00.000Z",
  };
  const storage = createMemoryStorage({
    [STORAGE_KEY]: JSON.stringify([existing]),
  });
  const result = seedSampleHistory(storage);

  assert.equal(result.seeded, false);
  assert.deepEqual(loadCalculationHistory(storage), [existing]);
  assert.equal(reloadSampleHistory(storage).length, 4);
  assert.equal(loadCalculationHistory(storage).length, 4);
});
