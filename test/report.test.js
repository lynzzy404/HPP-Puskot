import test from "node:test";
import assert from "node:assert/strict";

import { filterHistoryRecords, getHistorySummary } from "../js/report.js";

const records = [
  {
    usaha: { periode: "2026-12" },
    produk: { id: "kopsu-aren", nama: "Kopsu Aren", hargaJual: 20000 },
    qtyProduksi: 100,
    bahan: [{ nama: "Kopi", qty: 1, satuan: "g", harga: 100 }],
    btkl: [{ posisi: "Barista", jumlahPekerja: 1, tarifPerJam: 50, durasiJamAlokasi: 1 }],
    bop: [{
      namaBiaya: "Kemasan",
      kategori: "Bahan Penolong",
      modeAlokasi: "langsung",
      nominal: 50,
      keterangan: "Sesi",
    }],
  },
  {
    usaha: { periode: "2026-11" },
    produk: { id: "rice-bowl-chicken-cheese", nama: "Rice Bowl", hargaJual: 22000 },
    qtyProduksi: 50,
    bahan: [{ nama: "Beras", qty: 1, satuan: "g", harga: 100 }],
    btkl: [{ posisi: "Koki", jumlahPekerja: 1, tarifPerJam: 50, durasiJamAlokasi: 1 }],
    bop: [{
      namaBiaya: "Kemasan",
      kategori: "Bahan Penolong",
      modeAlokasi: "langsung",
      nominal: 50,
      keterangan: "Sesi",
    }],
  },
];

test("filter riwayat menerapkan periode, produk, dan kategori bersama-sama", () => {
  const filtered = filterHistoryRecords(records, {
    period: "2026-12",
    productId: "kopsu-aren",
    category: "Kopi susu",
  });

  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].produk.id, "kopsu-aren");
});

test("ringkasan riwayat mengikuti rumus produksi dan kategori produk", () => {
  const summary = getHistorySummary(records[0]);

  assert.equal(summary.kategori, "Kopi susu");
  assert.equal(summary.totalBBB, 100);
  assert.equal(summary.totalBTKL, 50);
  assert.equal(summary.totalBOP, 50);
  assert.equal(summary.totalBiayaProduksi, 200);
  assert.equal(summary.hppPerUnit, 2);
  assert.equal(summary.margin, 99.99);
});
