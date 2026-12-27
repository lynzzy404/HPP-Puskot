import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import { calculateReceipt } from "../js/calc.js";
import {
  DEMO_PERIOD,
  DEMO_PRODUCT_IDS,
  getDemoCalculation,
  getDemoNotificationMessage,
  shouldConfirmDemoReplacement,
} from "../js/demo-data.js";
import {
  createCalculationCSV,
  createCalculationHistoryCSV,
  loadCalculationHistory,
  normalizeCalculationData,
  parseCalculationJSON,
  saveCalculationHistory,
  serializeCalculationJSON,
  STORAGE_KEY,
} from "../js/storage.js";
import { seedSampleHistory } from "../js/seeder.js";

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

const closeTo = (actual, expected, epsilon = 0.005) => {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `diharapkan mendekati ${expected}, diterima ${actual}`,
  );
};

const EXPECTED = [
  {
    id: "kopsu-aren",
    name: "Kopsu Aren",
    unit: "Cup",
    qty: 120,
    price: 20000,
    bbb: 928800,
    btkl: 80000,
    bop: 254400,
    total: 1263200,
    hpp: "10526.67",
    margin: "47.37",
    markup: "89.99",
    materials: [
      ["Biji kopi (blend espresso)", 2160, "gram", 200],
      ["Susu UHT", 14400, "ml", 22],
      ["Gula aren cair", 2400, "ml", 65],
      ["Es kristal", 12000, "gram", 2],
    ],
    overheadNames: [
      "Cup, lid & sedotan",
      "Listrik mesin espresso & grinder",
      "Penyusutan mesin espresso & grinder",
      "Air & bahan pembersih",
      "Penyusutan peralatan pendukung",
    ],
  },
  {
    id: "americano-ice",
    name: "Americano Ice",
    unit: "Cup",
    qty: 120,
    price: 20000,
    bbb: 468000,
    btkl: 56000,
    bop: 254400,
    total: 778400,
    hpp: "6486.67",
    margin: "67.57",
    markup: "208.32",
    materials: [
      ["Biji kopi (blend espresso)", 2040, "gram", 200],
      ["Air mineral", 24000, "ml", 1.5],
      ["Es kristal", 12000, "gram", 2],
    ],
    overheadNames: [
      "Cup, lid & sedotan",
      "Listrik mesin espresso & grinder",
      "Penyusutan mesin espresso & grinder",
      "Air & bahan pembersih",
      "Penyusutan peralatan pendukung",
    ],
  },
  {
    id: "red-velvet-milkshake",
    name: "Red Velvet Milkshake",
    unit: "Cup",
    qty: 100,
    price: 15000,
    bbb: 775000,
    btkl: 64000,
    bop: 182000,
    total: 1021000,
    hpp: "10210.00",
    margin: "31.93",
    markup: "46.91",
    materials: [
      ["Powder red velvet", 2000, "gram", 100],
      ["Susu UHT", 12000, "ml", 22],
      ["Es krim vanilla", 4000, "gram", 50],
      ["Susu kental manis", 1000, "ml", 45],
      ["Taburan bubuk red velvet", 500, "gram", 100],
      ["Es kristal", 8000, "gram", 2],
    ],
    overheadNames: [
      "Cup, lid & sedotan",
      "Listrik blender",
      "Penyusutan blender & freezer",
      "Air & bahan pembersih",
      "Penyusutan peralatan pendukung",
    ],
  },
  {
    id: "rice-bowl-chicken-cheese",
    name: "Rice Bowl Chicken Cheese",
    unit: "Bowl",
    qty: 60,
    price: 22000,
    bbb: 553800,
    btkl: 47500,
    bop: 148800,
    total: 750100,
    hpp: "12501.67",
    margin: "43.17",
    markup: "75.98",
    materials: [
      ["Beras", 3600, "gram", 16],
      ["Ayam fillet", 3600, "gram", 50],
      ["Tepung bumbu", 900, "gram", 28],
      ["Saus keju", 1200, "gram", 88],
      ["Kentang goreng beku", 1800, "gram", 38],
      ["Coleslaw (kol, wortel, mayo)", 1500, "gram", 30],
      ["Selada", 600, "gram", 32],
      ["Cabai & wijen (garnish)", 240, "gram", 55],
      ["Minyak goreng", 900, "ml", 22],
      ["Bumbu marinasi & bawang", 600, "gram", 33],
    ],
    overheadNames: [
      "Bowl kemasan & sendok",
      "Gas LPG dapur",
      "Listrik rice cooker",
      "Penyusutan kompor & freezer",
      "Air & bahan pembersih",
      "Penyusutan peralatan pendukung",
    ],
  },
];

test("data demo empat menu memakai simulasi Januari 2027 dan menghasilkan angka wajib", () => {
  assert.equal(DEMO_PERIOD, "2027-01");
  assert.deepEqual(DEMO_PRODUCT_IDS, EXPECTED.map((item) => item.id));

  for (const expected of EXPECTED) {
    const data = getDemoCalculation(expected.id);
    assert.equal(data.schemaVersion, 1);
    assert.equal(data.usaha.periode, "2027-01");
    assert.equal(data.produk.id, expected.id);
    assert.equal(data.produk.nama, expected.name);
    assert.equal(data.produk.satuan, expected.unit);
    assert.equal(data.produk.hargaJual, expected.price);
    assert.equal(data.qtyProduksi, expected.qty);
    assert.deepEqual(
      data.bahan.map((row) => [row.nama, row.qty, row.satuan, row.harga]),
      expected.materials,
    );
    assert.equal(data.btkl.length, 1);
    assert.deepEqual(
      data.bop.map((row) => row.namaBiaya),
      expected.overheadNames,
    );

    const normalized = normalizeCalculationData(data);
    assert.equal(normalized.usaha.periode, "2027-01");
    assert.equal(normalized.qtyProduksi, expected.qty);

    const result = calculateReceipt({
      qty: data.qtyProduksi,
      materials: data.bahan,
      labor: data.btkl,
      overhead: data.bop,
      sellingPrice: data.produk.hargaJual,
      targetMargin: 40,
    });
    assert.equal(result.valid, true);
    assert.equal(result.bbb, expected.bbb);
    assert.equal(result.btkl, expected.btkl);
    assert.equal(result.bop, expected.bop);
    assert.equal(result.total, expected.total);
    assert.equal(result.hpp.toFixed(2), expected.hpp);
    assert.equal(result.margin.toFixed(2), expected.margin);
    assert.equal(result.markup.toFixed(2), expected.markup);
  }
});

test("data demo Kopsu Aren yang dinaikkan ke Rp22.000 menghasilkan margin 52,15 persen", () => {
  const data = getDemoCalculation("kopsu-aren");
  const result = calculateReceipt({
    qty: data.qtyProduksi,
    materials: data.bahan,
    labor: data.btkl,
    overhead: data.bop,
    sellingPrice: 22000,
    targetMargin: 40,
  });

  assert.equal(result.valid, true);
  closeTo(result.margin, 52.15, 0.005);
});

test("pengambilan data demo tidak mengubah riwayat lama dan penyimpanan demo tidak menimpa contoh Desember 2026", () => {
  const storage = createMemoryStorage();
  const seeded = seedSampleHistory(storage);
  assert.equal(seeded.history.length, 4);
  assert.ok(seeded.history.every((record) => record.usaha.periode === "2026-12"));
  const rawHistoryBefore = storage.getItem(STORAGE_KEY);

  for (const productId of DEMO_PRODUCT_IDS) {
    getDemoCalculation(productId).bahan[0].qty = -1;
  }
  assert.equal(storage.getItem(STORAGE_KEY), rawHistoryBefore);
  assert.deepEqual(loadCalculationHistory(storage), seeded.history);

  let updated = seeded.history;
  for (const [index, productId] of DEMO_PRODUCT_IDS.entries()) {
    updated = saveCalculationHistory(
      getDemoCalculation(productId),
      storage,
      `2027-01-15T08:0${index}:00.000Z`,
    );
  }

  assert.equal(updated.length, 8);
  assert.deepEqual(updated.slice(4), seeded.history);
  assert.equal(loadCalculationHistory(storage).length, 8);
  for (const expected of EXPECTED) {
    const record = updated.find((item) => item.produk.id === expected.id && item.usaha.periode === "2027-01");
    assert.ok(record, `record demo ${expected.name} harus tersimpan`);
    assert.equal(record.qtyProduksi, expected.qty);
    assert.equal(record.produk.hargaJual, expected.price);
  }
});

test("data demo yang tersimpan dapat diekspor CSV dan JSON lalu diimpor kembali", () => {
  const storage = createMemoryStorage();
  seedSampleHistory(storage);
  for (const [index, productId] of DEMO_PRODUCT_IDS.entries()) {
    saveCalculationHistory(
      getDemoCalculation(productId),
      storage,
      `2027-01-16T08:0${index}:00.000Z`,
    );
  }
  const history = loadCalculationHistory(storage);

  const historyCsv = createCalculationHistoryCSV(history);
  assert.match(historyCsv, /RINGKASAN/);
  assert.match(historyCsv, /2027-01/);
  assert.match(historyCsv, /Data biaya: simulasi\/estimasi/);
  for (const expected of EXPECTED) {
    assert.ok(historyCsv.includes(expected.name));
    const record = history.find((item) => item.produk.id === expected.id && item.usaha.periode === "2027-01");
    assert.ok(record);

    const singleCsv = createCalculationCSV(record);
    assert.match(singleCsv, /2027-01/);
    assert.ok(singleCsv.includes(expected.name));

    const json = serializeCalculationJSON(record);
    const parsed = parseCalculationJSON(json);
    assert.deepEqual(parsed, normalizeCalculationData(record));
    assert.equal(parsed.usaha.periode, "2027-01");
    assert.equal(parsed.produk.hargaJual, expected.price);
  }
});

test("data demo menghasilkan salinan baru, pesan notifikasi, dan aturan konfirmasi", () => {
  const first = getDemoCalculation("kopsu-aren");
  first.bahan[0].qty = 1;
  first.bop[0].nominal = 1;
  const second = getDemoCalculation("kopsu-aren");
  assert.equal(second.bahan[0].qty, 2160);
  assert.equal(second.bop[0].nominal, 156000);

  assert.equal(
    getDemoNotificationMessage("kopsu-aren"),
    "Data Demo Menu Kopsu Aren berhasil dimuat",
  );
  assert.equal(
    getDemoNotificationMessage("rice-bowl-chicken-cheese"),
    "Data Demo Menu Rice Bowl Chicken Cheese berhasil dimuat",
  );
  assert.equal(shouldConfirmDemoReplacement(false), false);
  assert.equal(shouldConfirmDemoReplacement(true), true);
  assert.throws(() => getDemoCalculation("menu-tidak-ada"), /tidak tersedia/);
});

test("halaman kalkulator menyediakan tombol data demo, toast, dan animasi yang menghormati reduced motion", async () => {
  const html = await readFile(new URL("../kalkulator.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../css/style.css", import.meta.url), "utf8");
  const ui = await readFile(new URL("../js/ui.js", import.meta.url), "utf8");

  assert.match(html, /id="fill-demo-data"[^>]*>Isi Data Demo<\/button>/);
  assert.match(html, /id="demo-toast"/);
  assert.match(html, /id="demo-toast-message"[^>]*role="status"[^>]*aria-live="polite"/);
  assert.match(ui, /getDemoNotificationMessage/);
  assert.match(css, /\.demo-toast\s*\{[\s\S]*?transition:\s*opacity 200ms ease,\s*transform 200ms ease;/);
  assert.match(css, /@media \(prefers-reduced-motion:\s*reduce\)[\s\S]*?\.demo-toast[\s\S]*?transition:\s*none/);
  assert.match(css, /@media print[\s\S]*?\.demo-toast[\s\S]*?display:\s*none\s*!important/);
});
