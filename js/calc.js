export function validateQuantity(value) {
  const number = typeof value === "string" && value.trim() === ""
    ? Number.NaN
    : Number(value);

  return {
    valid: Number.isFinite(number) && Number.isInteger(number) && number > 0,
  };
}

export function validateCost(value) {
  const number = Number(value);
  return {
    valid: Number.isFinite(number) && number >= 0,
  };
}

export function calculateCostLine(quantity, rate) {
  const quantityEmpty = typeof quantity === "string" && quantity.trim() === "";
  const rateEmpty = typeof rate === "string" && rate.trim() === "";
  if (quantityEmpty && rateEmpty) {
    return { status: "empty", subtotal: 0 };
  }
  if (quantityEmpty || rateEmpty) {
    return { status: "incomplete", subtotal: 0 };
  }

  const amount = Number(quantity);
  const unitRate = Number(rate);
  if (
    !Number.isFinite(amount)
    || !Number.isFinite(unitRate)
    || amount < 0
    || unitRate < 0
  ) {
    return { status: "invalid", subtotal: 0 };
  }

  const subtotal = amount * unitRate;
  if (!Number.isFinite(subtotal)) {
    return { status: "invalid", subtotal: 0 };
  }
  return { status: "valid", subtotal };
}

export function calculateBBB(items) {
  return items.reduce((total, item) => {
    const quantity = Number(item.qty);
    const price = Number(item.harga);
    if (!Number.isFinite(quantity) || !Number.isFinite(price) || quantity < 0 || price < 0) {
      return total;
    }
    return total + quantity * price;
  }, 0);
}

export function calculateBTKL(items) {
  return items.reduce((total, item) => {
    if (
      Number.isFinite(Number(item.jumlahPekerja))
      && Number.isFinite(Number(item.tarifPerJam))
      && Number.isFinite(Number(item.durasiJamAlokasi))
    ) {
      return total
        + Number(item.jumlahPekerja)
        * Number(item.tarifPerJam)
        * Number(item.durasiJamAlokasi);
    }
    const amount = Number(item.jumlah);
    const rate = Number(item.tarif);
    if (!Number.isFinite(amount) || !Number.isFinite(rate) || amount < 0 || rate < 0) {
      return total;
    }
    return total + amount * rate;
  }, 0);
}

export function calculateBOP(items) {
  return items.reduce((total, item) => {
    if (item.modeAlokasi === "langsung") {
      const nominal = Number(item.nominal);
      return Number.isFinite(nominal) && nominal >= 0 ? total + nominal : total;
    }
    if (item.modeAlokasi === "alokasi") {
      const periodCost = Number(item.totalBiayaPeriode);
      const periodBasis = Number(item.jumlahDasarPeriode);
      const sessionBasis = Number(item.jumlahDasarSesi);
      if (
        Number.isFinite(periodCost)
        && Number.isFinite(periodBasis)
        && Number.isFinite(sessionBasis)
        && periodCost >= 0
        && periodBasis > 0
        && sessionBasis > 0
      ) {
        return total + (periodCost / periodBasis) * sessionBasis;
      }
      return total;
    }
    const amount = Number(item.jumlah);
    const rate = Number(item.tarif);
    return Number.isFinite(amount) && Number.isFinite(rate) && amount >= 0 && rate >= 0
      ? total + amount * rate
      : total;
  }, 0);
}

export function calculateTBP(bbb, btkl, bop) {
  const components = [bbb, btkl, bop].map(Number);
  if (components.some((value) => !Number.isFinite(value) || value < 0)) {
    return 0;
  }
  return components[0] + components[1] + components[2];
}

export function calculateHPP(total, qty) {
  if (!validateQuantity(qty).valid) {
    return 0;
  }
  const safeTotal = Number(total);
  if (!Number.isFinite(safeTotal) || safeTotal < 0) {
    return 0;
  }
  return safeTotal / qty;
}

export function calculateComposition(bbb, btkl, bop, total) {
  const safeTotal = Number(total);
  if (!Number.isFinite(safeTotal) || safeTotal <= 0) {
    return { bbb: 0, btkl: 0, bop: 0 };
  }
  return {
    bbb: (Number(bbb) / safeTotal) * 100,
    btkl: (Number(btkl) / safeTotal) * 100,
    bop: (Number(bop) / safeTotal) * 100,
  };
}

export function calculateMargin(sellingPrice, hpp) {
  const price = Number(sellingPrice);
  const cost = Number(hpp);
  if (!Number.isFinite(price) || !Number.isFinite(cost) || price <= 0) {
    return 0;
  }
  return ((price - cost) / price) * 100;
}

export function calculateMarkup(sellingPrice, hpp) {
  const price = Number(sellingPrice);
  const cost = Number(hpp);
  if (!Number.isFinite(price) || !Number.isFinite(cost) || cost <= 0) {
    return 0;
  }
  return ((price - cost) / cost) * 100;
}

export function calculatePriceForMargin(hpp, marginPercent) {
  const cost = Number(hpp);
  const margin = Number(marginPercent);
  if (
    !Number.isFinite(cost)
    || cost < 0
    || !Number.isFinite(margin)
    || margin < 0
    || margin >= 100
  ) {
    return { exact: 0, suggested: 0 };
  }

  const exact = cost / (1 - margin / 100);
  const suggested = Math.ceil(exact / 500) * 500;
  return { exact, suggested };
}

export function calculateDepreciation(assetPrice, residualValue, usefulLifeMonths) {
  const price = Number(assetPrice);
  const residual = Number(residualValue);
  const months = Number(usefulLifeMonths);
  if (
    !Number.isFinite(price)
    || !Number.isFinite(residual)
    || !Number.isFinite(months)
    || price < 0
    || residual < 0
    || residual > price
    || months <= 0
  ) {
    return 0;
  }
  return (price - residual) / months;
}

export function calculateProduct({ qty, bbb, btkl, bop, sellingPrice }) {
  const quantity = validateQuantity(qty);
  if (!quantity.valid) {
    return {
      valid: false,
      message: "Qty produksi harus bilangan bulat positif.",
    };
  }

  const components = [bbb, btkl, bop].map((value) => {
    const cost = validateCost(value);
    return cost.valid ? Number(value) : null;
  });
  if (components.some((value) => value === null)) {
    return {
      valid: false,
      message: "Biaya harus berupa angka tidak negatif.",
    };
  }

  const [safeBBB, safeBTKL, safeBOP] = components;
  const total = calculateTBP(safeBBB, safeBTKL, safeBOP);
  const hpp = calculateHPP(total, qty);
  const composition = calculateComposition(safeBBB, safeBTKL, safeBOP, total);
  const margin = calculateMargin(sellingPrice, hpp);
  const markup = calculateMarkup(sellingPrice, hpp);

  return {
    valid: true,
    bbb: safeBBB,
    btkl: safeBTKL,
    bop: safeBOP,
    total,
    hpp,
    composition,
    margin,
    markup,
  };
}

export function calculateReceipt({
  qty,
  materials,
  labor,
  overhead,
  sellingPrice,
  targetMargin,
}) {
  const quantity = validateQuantity(qty);
  if (!quantity.valid) {
    return { valid: false, message: "Qty produksi harus bilangan bulat positif." };
  }

  if (!Array.isArray(materials) || materials.length === 0) {
    return { valid: false, message: "BBB: minimal satu baris biaya valid harus diisi." };
  }
  let validMaterials = 0;
  for (const [index, row] of materials.entries()) {
    const label = `BBB baris ${index + 1}`;
    if (!row || typeof row !== "object") {
      return { valid: false, message: `${label}: data baris tidak valid.` };
    }
    const empty = [row.nama, row.qty, row.harga].every(
      (value) => value === undefined || value === null || value === "",
    );
    if (empty) {
      continue;
    }
    const line = calculateCostLine(row.qty, row.harga);
    if (line.status !== "valid") {
      return { valid: false, message: `${label}: jumlah dan harga belum valid.` };
    }
    if (typeof row.nama !== "string" || !row.nama.trim()) {
      return { valid: false, message: `${label}: nama belum diisi.` };
    }
    if (Number(row.qty) <= 0) {
      return { valid: false, message: `${label}: jumlah harus lebih dari 0.` };
    }
    if (typeof row.satuan !== "string" || !row.satuan.trim()) {
      return { valid: false, message: `${label}: satuan belum diisi.` };
    }
    validMaterials += 1;
  }
  if (validMaterials === 0) {
    return { valid: false, message: "BBB: minimal satu baris biaya valid harus diisi." };
  }

  if (!Array.isArray(labor) || labor.length === 0) {
    return { valid: false, message: "BTKL: minimal satu baris biaya valid harus diisi." };
  }
  let validLabor = 0;
  for (const [index, row] of labor.entries()) {
    const label = `BTKL baris ${index + 1}`;
    if (!row || typeof row !== "object") {
      return { valid: false, message: `${label}: data baris tidak valid.` };
    }
    const isLegacy = row.jumlah !== undefined || row.tarif !== undefined;
    const empty = isLegacy
      ? [row.nama, row.jumlah, row.satuan, row.tarif].every(
        (value) => value === undefined || value === null || value === "",
      )
      : [
        row.posisi,
        row.jumlahPekerja,
        row.tarifPerJam,
        row.durasiJamAlokasi,
        row.catatanKonversi,
      ].every((value) => value === undefined || value === null || value === "");
    if (empty) {
      continue;
    }
    if (isLegacy) {
      if (row.satuan !== "jam") {
        return {
          valid: false,
          message: `${label}: data lama memakai satuan selain jam; ubah ke alokasi per jam.`,
        };
      }
      const line = calculateCostLine(row.jumlah, row.tarif);
      if (
        line.status !== "valid"
        || typeof row.nama !== "string"
        || !row.nama.trim()
        || Number(row.jumlah) <= 0
      ) {
        return { valid: false, message: `${label}: data BTKL lama tidak valid.` };
      }
      validLabor += 1;
      continue;
    }
    const values = [row.jumlahPekerja, row.tarifPerJam, row.durasiJamAlokasi]
      .map(Number);
    if (
      typeof row.posisi !== "string"
      || !row.posisi.trim()
      || values.some((value) => !Number.isFinite(value) || value < 0)
      || values[0] <= 0
      || values[2] <= 0
    ) {
      return { valid: false, message: `${label}: posisi, pekerja, tarif, dan durasi harus valid.` };
    }
    validLabor += 1;
  }
  if (validLabor === 0) {
    return { valid: false, message: "BTKL: minimal satu baris biaya valid harus diisi." };
  }

  if (!Array.isArray(overhead) || overhead.length === 0) {
    return { valid: false, message: "BOP: minimal satu baris biaya valid harus diisi." };
  }
  let validOverhead = 0;
  for (const [index, row] of overhead.entries()) {
    const label = `BOP baris ${index + 1}`;
    if (!row || typeof row !== "object") {
      return { valid: false, message: `${label}: data baris tidak valid.` };
    }
    const empty = row.jumlah !== undefined || row.tarif !== undefined
      ? [row.nama, row.jumlah, row.tarif].every(
        (value) => value === undefined || value === null || value === "",
      )
      : [
        row.namaBiaya,
        row.totalBiayaPeriode,
        row.dasarAlokasi,
        row.jumlahDasarPeriode,
        row.jumlahDasarSesi,
        row.nominal,
        row.keterangan,
      ].every((value) => value === undefined || value === null || value === "");
    if (empty) {
      continue;
    }
    if (row.jumlah !== undefined || row.tarif !== undefined) {
      const line = calculateCostLine(row.jumlah, row.tarif);
      if (
        line.status !== "valid"
        || typeof row.nama !== "string"
        || !row.nama.trim()
        || Number(row.jumlah) <= 0
      ) {
        return { valid: false, message: `${label}: data BOP lama tidak valid.` };
      }
      validOverhead += 1;
      continue;
    }
    if (
      typeof row.namaBiaya !== "string"
      || !row.namaBiaya.trim()
      || !["Tetap", "Variabel", "Bahan Penolong"].includes(row.kategori)
    ) {
      return { valid: false, message: `${label}: nama biaya dan kategori wajib diisi.` };
    }
    if (row.modeAlokasi === "langsung") {
      const amount = Number(row.nominal);
      if (!Number.isFinite(amount) || amount < 0) {
        return { valid: false, message: `${label}: nominal langsung harus berupa angka nol atau lebih.` };
      }
      if (typeof row.keterangan !== "string" || !row.keterangan.trim()) {
        return { valid: false, message: `${label}: keterangan wajib diisi.` };
      }
    } else if (row.modeAlokasi === "alokasi") {
      const total = Number(row.totalBiayaPeriode);
      const periodBasis = Number(row.jumlahDasarPeriode);
      const sessionBasis = Number(row.jumlahDasarSesi);
      if (
        typeof row.dasarAlokasi !== "string"
        || !row.dasarAlokasi.trim()
        || !Number.isFinite(total)
        || total < 0
        || !Number.isFinite(periodBasis)
        || periodBasis <= 0
        || !Number.isFinite(sessionBasis)
        || sessionBasis <= 0
      ) {
        return { valid: false, message: `${label}: data alokasi belum valid.` };
      }
    } else {
      return { valid: false, message: `${label}: pilih mode langsung atau alokasi.` };
    }
    validOverhead += 1;
  }
  if (validOverhead === 0) {
    return { valid: false, message: "BOP: minimal satu baris biaya valid harus diisi." };
  }

  const price = Number(sellingPrice);
  if (!Number.isFinite(price) || price < 0) {
    return {
      valid: false,
      message: "Harga jual harus berupa angka nol atau lebih.",
    };
  }

  const bbb = calculateBBB(materials);
  const btkl = calculateBTKL(labor);
  const bop = calculateBOP(overhead);
  if (![bbb, btkl, bop, bbb + btkl + bop].every(Number.isFinite)) {
    return {
      valid: false,
      message: "Total biaya terlalu besar untuk dihitung.",
    };
  }

  const result = calculateProduct({
    qty,
    bbb,
    btkl,
    bop,
    sellingPrice: price,
  });
  if (!result.valid) {
    return result;
  }
  if (![result.total, result.hpp, result.margin, result.markup].every(Number.isFinite)) {
    return {
      valid: false,
      message: "Hasil perhitungan terlalu besar untuk ditampilkan.",
    };
  }

  const margin = typeof targetMargin === "string" && targetMargin.trim() === ""
    ? Number.NaN
    : Number(targetMargin);
  const marginValid = Number.isFinite(margin) && margin >= 0 && margin < 100;
  const priceSimulation = marginValid
    ? calculatePriceForMargin(result.hpp, margin)
    : null;
  const simulationValid = marginValid
    && Number.isFinite(priceSimulation.exact)
    && Number.isFinite(priceSimulation.suggested);

  return {
    ...result,
    belowHpp: price < result.hpp,
    simulationValid,
    simulationMessage: !marginValid
      ? "Target margin harus 0 sampai kurang dari 100%."
      : simulationValid
        ? ""
        : "Harga simulasi terlalu besar untuk ditampilkan.",
    priceSimulation: simulationValid ? priceSimulation : null,
  };
}
