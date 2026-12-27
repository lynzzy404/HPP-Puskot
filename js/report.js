import { calculateReceipt } from "./calc.js";
import { getProductCategory } from "./product.js";

export function filterHistoryRecords(records, filters = {}) {
  return records.filter((record) => (
    (!filters.period || record.usaha.periode === filters.period)
    && (!filters.productId || record.produk.id === filters.productId)
    && (!filters.category || getProductCategory(record.produk.id) === filters.category)
  ));
}

export function getHistorySummary(record) {
  const result = calculateReceipt({
    qty: record.qtyProduksi,
    materials: record.bahan,
    labor: record.btkl,
    overhead: record.bop,
    sellingPrice: record.produk.hargaJual,
    targetMargin: 40,
  });
  if (!result.valid) {
    throw new Error(`Perhitungan ${record.produk.nama} tidak valid: ${result.message}`);
  }

  return {
    periode: record.usaha.periode,
    produk: record.produk.nama,
    produkId: record.produk.id,
    kategori: getProductCategory(record.produk.id) ?? "Lainnya",
    jumlahProduksi: record.qtyProduksi,
    totalBBB: result.bbb,
    totalBTKL: result.btkl,
    totalBOP: result.bop,
    totalBiayaProduksi: result.total,
    hppPerUnit: result.hpp,
    hargaJual: record.produk.hargaJual,
    margin: result.margin,
  };
}
