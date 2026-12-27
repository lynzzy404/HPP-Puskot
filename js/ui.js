import {
  calculateBBB,
  calculateBTKL,
  calculateBOP,
  calculateCostLine,
  calculateReceipt,
  validateQuantity,
} from "./calc.js";
import {
  createCalculationCSV,
  createCalculationHistoryCSV,
  deleteCalculationHistoryRecord,
  loadCalculationDraft,
  normalizeCalculationData,
  parseCalculationJSON,
  saveCalculationDraft,
  saveCalculationHistory,
  serializeCalculationJSON,
  shouldConfirmDraftReplacement,
} from "./storage.js";
import {
  getProductCategory,
  getProductPhotoPath,
  getProductPhotoUrl,
} from "./product.js";
import { filterHistoryRecords, getHistorySummary } from "./report.js";
import {
  getDemoCalculation,
  getDemoNotificationMessage,
  shouldConfirmDemoReplacement,
} from "./demo-data.js";
import { reloadSampleHistory, seedSampleHistory } from "./seeder.js";
import {
  applyNumberInputEdit,
  formatNumberDisplay,
  parseNumberInput,
} from "./number-format.js";
import logoUrl from "../assets/img/logo-puskot-transparan.png";

const products = [
  {
    id: "kopsu-aren",
    name: "Kopsu Aren",
    unit: "Cup",
    price: 20000,
    image: getProductPhotoUrl("kopsu-aren"),
  },
  {
    id: "americano-ice",
    name: "Americano Ice",
    unit: "Cup",
    price: 20000,
    image: getProductPhotoUrl("americano-ice"),
  },
  {
    id: "red-velvet-milkshake",
    name: "Red Velvet Milkshake",
    unit: "Cup",
    price: 15000,
    image: getProductPhotoUrl("red-velvet-milkshake"),
  },
  {
    id: "rice-bowl-chicken-cheese",
    name: "Rice Bowl Chicken Cheese",
    unit: "Bowl",
    price: 22000,
    image: getProductPhotoUrl("rice-bowl-chicken-cheese"),
  },
];

const form = document.querySelector("#identity-form");
const productSelect = document.querySelector("#product-select");
const productName = document.querySelector("#product-name");
const productUnit = document.querySelector("#product-unit");
const productPrice = document.querySelector("#product-price");
const productPriceError = document.querySelector("#product-price-error");
const productImage = document.querySelector("#product-image");
const photoFallback = document.querySelector("#photo-fallback");
const fallbackName = document.querySelector("#fallback-name");
const productUpload = document.querySelector("#product-upload");
const photoStatus = document.querySelector("#photo-status");
const draftStatus = document.querySelector("#draft-status");
const editedProducts = new Map();
const businessName = document.querySelector("#business-name");
const businessLocation = document.querySelector("#business-location");
const businessPeriod = document.querySelector("#business-period");
const demoButton = document.querySelector("#fill-demo-data");
const demoToast = document.querySelector("#demo-toast");
const demoToastMessage = document.querySelector("#demo-toast-message");
const demoToastClose = document.querySelector("#demo-toast-close");

if (
  !form
  || !productSelect
  || !productName
  || !productUnit
  || !productPrice
  || !productPriceError
  || !productImage
  || !photoFallback
  || !fallbackName
  || !productUpload
  || !photoStatus
  || !draftStatus
  || !businessName
  || !businessLocation
  || !businessPeriod
  || !demoButton
  || !demoToast
  || !demoToastMessage
  || !demoToastClose
) {
  throw new Error("Form identitas usaha dan produk tidak lengkap.");
}

let currentProduct = products[0];
let draftDirty = false;
let draftReady = false;
let formSource = "empty";
let uploadedImageUrl = null;
const uploadedImageUrls = new Set();

const NUMBER_ERROR_MESSAGES = {
  format: "Format angka tidak dikenali. Gunakan titik untuk ribuan dan koma untuk desimal, misalnya 1.500,5.",
  decimal_not_allowed: "Jumlah produksi harus lebih dari 0 dan berupa bilangan bulat. Isi banyaknya unit yang dibuat.",
  not_finite: "Angka terlalu besar untuk dihitung.",
};
const acceptedNumberValues = new WeakMap();
const numericInputErrors = new WeakMap();

function getNumberErrorMessage(code) {
  return NUMBER_ERROR_MESSAGES[code] ?? NUMBER_ERROR_MESSAGES.format;
}

function isDecimalNumberInput(input) {
  return input.dataset.numberInput !== "numeric";
}

function readNumberField(input) {
  return parseNumberInput(input.value, {
    allowDecimal: isDecimalNumberInput(input),
  });
}

function getRawNumberField(input) {
  return readNumberField(input).raw ?? "";
}

function getCalculationNumber(input) {
  const parsed = readNumberField(input);
  if (parsed.status === "valid") {
    return parsed.value;
  }
  if (parsed.status === "empty") {
    return "";
  }
  return Number.NaN;
}

function initializeNumberField(input) {
  const parsed = parseNumberInput(input.value, {
    allowDecimal: isDecimalNumberInput(input),
  });
  const display = parsed.status === "valid" || parsed.status === "incomplete"
    ? formatNumberDisplay(parsed.raw)
    : "";
  input.value = display;
  acceptedNumberValues.set(input, display);
}

function setNumberFieldValue(input, value) {
  const display = formatNumberDisplay(value ?? "");
  input.value = display;
  acceptedNumberValues.set(input, display);
  numericInputErrors.delete(input);
  input.removeAttribute("aria-invalid");
  return display;
}

function handleNumberInputEdit(input, event) {
  const previousValue = acceptedNumberValues.get(input) ?? "";
  const nextValue = input.value;
  const result = applyNumberInputEdit({
    previousValue,
    nextValue,
    selectionStart: input.selectionStart ?? nextValue.length,
    selectionEnd: input.selectionEnd ?? nextValue.length,
    inputType: event?.inputType ?? "",
    allowDecimal: isDecimalNumberInput(input),
  });
  input.value = result.value;
  acceptedNumberValues.set(input, result.value);
  if (result.error) {
    numericInputErrors.set(input, result.error);
  } else {
    numericInputErrors.delete(input);
  }
  try {
    input.setSelectionRange(result.selectionStart, result.selectionEnd);
  } catch {
    // Kontrol non-teks tidak mendukung pemilihan kursor.
  }
  return result;
}

function syncProductPriceError() {
  const code = numericInputErrors.get(productPrice);
  if (code) {
    productPrice.setAttribute("aria-invalid", "true");
    productPriceError.textContent = getNumberErrorMessage(code);
    productPriceError.hidden = false;
    return;
  }
  productPrice.removeAttribute("aria-invalid");
  productPriceError.textContent = "";
  productPriceError.hidden = true;
}

function setProductPhoto(source, name) {
  fallbackName.textContent = name || "Foto produk tidak tersedia";
  photoFallback.setAttribute("aria-label", `Foto ${name} tidak tersedia`);
  photoFallback.hidden = true;
  productImage.hidden = false;
  productImage.alt = `Foto ${name}`;
  if (!source) {
    showPhotoFallback();
    return;
  }
  productImage.src = source;
}

function showPhotoFallback() {
  productImage.hidden = true;
  photoFallback.hidden = false;
}

function saveCurrentProduct() {
  editedProducts.set(currentProduct.id, {
    name: productName.value,
    unit: productUnit.value,
    price: getRawNumberField(productPrice),
    uploadedImageUrl,
    image: uploadedImageUrl
      || editedProducts.get(currentProduct.id)?.image
      || currentProduct.image,
  });
  fallbackName.textContent = productName.value || currentProduct.name;
  photoFallback.setAttribute(
    "aria-label",
    `Foto ${productName.value || currentProduct.name} tidak tersedia`,
  );
}

productImage.addEventListener("error", showPhotoFallback);

productSelect.addEventListener("change", () => {
  const nextProductId = productSelect.value;
  if (shouldConfirmDraftReplacement(
    { productId: currentProduct.id, dirty: draftDirty },
    nextProductId,
  )) {
    const nextProduct = products.find((product) => product.id === nextProductId);
    const confirmed = window.confirm(
      `Isian untuk produk lain belum disimpan. Ganti dengan ${nextProduct.name}?`,
    );
    if (!confirmed) {
      productSelect.value = currentProduct.id;
      return;
    }
    resetForProduct(nextProduct);
    return;
  }

  saveCurrentProduct();
  currentProduct = products.find((product) => product.id === nextProductId);
  const edited = editedProducts.get(currentProduct.id);
  uploadedImageUrl = edited?.uploadedImageUrl ?? null;
  productName.value = edited?.name ?? currentProduct.name;
  productUnit.value = edited?.unit ?? currentProduct.unit;
  setNumberFieldValue(productPrice, edited?.price ?? currentProduct.price);
  syncProductPriceError();
  productUpload.value = "";
  photoStatus.textContent = "";
  setProductPhoto(edited?.image ?? currentProduct.image, productName.value);
  updateReceipt();
  if (formSource === "demo" || formSource === "empty") {
    persistDraft();
  }
});

productName.addEventListener("input", () => {
  saveCurrentProduct();
  updateReceipt();
});
productUnit.addEventListener("input", () => {
  saveCurrentProduct();
  updateReceipt();
});
productPrice.addEventListener("input", (event) => {
  handleNumberInputEdit(productPrice, event);
  syncProductPriceError();
  if (numericInputErrors.has(productPrice)) {
    return;
  }
  saveCurrentProduct();
  updateReceipt();
});

productUpload.addEventListener("change", () => {
  const [file] = productUpload.files ?? [];
  if (!file) {
    return;
  }

  if (!file.type.startsWith("image/")) {
    photoStatus.textContent = "Pilih berkas gambar untuk foto produk.";
    productUpload.value = "";
    return;
  }

  if (uploadedImageUrl) {
    URL.revokeObjectURL(uploadedImageUrl);
    uploadedImageUrls.delete(uploadedImageUrl);
  }
  uploadedImageUrl = URL.createObjectURL(file);
  uploadedImageUrls.add(uploadedImageUrl);
  saveCurrentProduct();
  setProductPhoto(uploadedImageUrl, productName.value);
  photoStatus.textContent = "Foto produk siap ditampilkan.";
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
});

window.addEventListener("pagehide", () => {
  for (const imageUrl of uploadedImageUrls) {
    URL.revokeObjectURL(imageUrl);
  }
});

const costSectionConfig = {
  materials: {
    list: document.querySelector("#materials-list"),
    total: document.querySelector("#materials-total"),
    button: document.querySelector("#add-material"),
    singular: "bahan",
    label: "BBB",
    quantityLabel: "Jumlah dipakai",
    rateLabel: "Harga satuan (Rp)",
    rateName: "harga",
    kind: "material",
    hasUnit: true,
  },
  labor: {
    list: document.querySelector("#labor-list"),
    total: document.querySelector("#labor-total"),
    button: document.querySelector("#add-labor"),
    singular: "tenaga kerja",
    label: "BTKL",
    quantityLabel: "Jumlah",
    rateLabel: "Tarif (Rp)",
    rateName: "tarif",
    kind: "labor",
    hasUnit: true,
  },
  overhead: {
    list: document.querySelector("#overhead-list"),
    total: document.querySelector("#overhead-total"),
    button: document.querySelector("#add-overhead"),
    singular: "biaya overhead",
    label: "BOP",
    quantityLabel: "Jumlah",
    rateLabel: "Tarif (Rp)",
    rateName: "tarif",
    kind: "overhead",
    hasUnit: false,
  },
};

const productionQuantity = document.querySelector("#production-quantity");
const productionError = document.querySelector("#production-error");
const receiptContext = document.querySelector("#receipt-context");
const receiptStatus = document.querySelector("#receipt-status");
const lossWarning = document.querySelector("#loss-warning");
const targetMargin = document.querySelector("#target-margin");
const simulationError = document.querySelector("#simulation-error");
const receiptOutputs = {
  bbb: document.querySelector("#receipt-bbb"),
  btkl: document.querySelector("#receipt-btkl"),
  bop: document.querySelector("#receipt-bop"),
  total: document.querySelector("#receipt-total"),
  compositionBBB: document.querySelector("#composition-bbb"),
  compositionBTKL: document.querySelector("#composition-btkl"),
  compositionBOP: document.querySelector("#composition-bop"),
  hpp: document.querySelector("#receipt-hpp"),
  price: document.querySelector("#receipt-price"),
  margin: document.querySelector("#receipt-margin"),
  markup: document.querySelector("#receipt-markup"),
  simulationExact: document.querySelector("#simulation-exact"),
  simulationSuggested: document.querySelector("#simulation-suggested"),
};
const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});
const exactRupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const percentageFormatter = new Intl.NumberFormat("id-ID", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
let costRowSequence = 0;
let productionTouched = false;
const costRowCounters = { materials: 0, labor: 0, overhead: 0 };
let currentCostData = {
  entries: { materials: [], labor: [], overhead: [] },
  valid: true,
};

if (
  !productionQuantity
  || !productionError
  || !receiptContext
  || !receiptStatus
  || !lossWarning
  || !targetMargin
  || !simulationError
  || Object.values(receiptOutputs).some((output) => !output)
) {
  throw new Error("Struk HPP atau kontrol produksi tidak lengkap.");
}

initializeNumberField(productPrice);
initializeNumberField(productionQuantity);
initializeNumberField(targetMargin);

function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  if (text !== undefined) {
    element.textContent = text;
  }
  return element;
}

function createCostField({ labelText, id, type = "text", placeholder = "" }) {
  const field = createElement("div", "field");
  const label = createElement("label", "", labelText);
  const input = document.createElement(type === "select" ? "select" : "input");
  input.id = id;
  input.dataset.costInput = labelText;
  label.htmlFor = id;

  if (type === "number") {
    input.type = "text";
    input.dataset.numberInput = "decimal";
    input.inputMode = "decimal";
    initializeNumberField(input);
  } else if (type === "text") {
    input.type = "text";
  }
  if (placeholder) {
    input.placeholder = placeholder;
  }

  field.append(label, input);
  return { field, input };
}

function addCostRow(sectionName) {
  const config = costSectionConfig[sectionName];
  const sequence = ++costRowSequence;
  const rowNumber = ++costRowCounters[sectionName];
  const row = createElement("div", "cost-row");
  row.dataset.costKind = config.kind;
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", `${config.singular} ${rowNumber}`);

  const heading = createElement("div", "cost-row-heading");
  const rowTitle = createElement("h4", "", `${config.singular} ${rowNumber}`);
  const removeButton = createElement("button", "text-button", "Hapus");
  removeButton.type = "button";
  removeButton.setAttribute(
    "aria-label",
    `Hapus ${config.singular} ${rowNumber}`,
  );
  heading.append(rowTitle, removeButton);

  const fields = createElement("div", "cost-row-fields");
  const nameField = createCostField({
    labelText: config.kind === "material"
      ? "Nama bahan"
      : config.kind === "labor"
        ? "Posisi"
        : "Nama biaya",
    id: `cost-${sequence}-name`,
    placeholder: config.kind === "material"
      ? "Contoh: Biji kopi"
      : config.kind === "labor"
        ? "Contoh: Barista"
        : "Contoh: Kemasan",
  });
  nameField.input.dataset.role = "name";
  fields.append(nameField.field);

  const appendNumberField = (labelText, role, placeholder = "") => {
    const field = createCostField({
      labelText,
      id: `cost-${sequence}-${role}`,
      type: "number",
      placeholder,
    });
    field.input.dataset.role = role;
    fields.append(field.field);
    return field.input;
  };
  const appendSelectField = (labelText, role, options) => {
    const field = createCostField({
      labelText,
      id: `cost-${sequence}-${role}`,
      type: "select",
    });
    field.input.dataset.role = role;
    for (const [value, label] of options) {
      const option = createElement("option", "", label);
      option.value = value;
      field.input.append(option);
    }
    fields.append(field.field);
    return field.input;
  };
  const appendTextField = (labelText, role, placeholder = "") => {
    const field = createCostField({
      labelText,
      id: `cost-${sequence}-${role}`,
      placeholder,
    });
    field.input.dataset.role = role;
    fields.append(field.field);
    return field.input;
  };

  if (sectionName === "materials") {
    const quantity = appendNumberField("Jumlah dipakai", "quantity");
    const unit = appendTextField("Satuan", "unit", "g, ml, pcs");
    const rate = appendNumberField("Harga satuan (Rp)", "rate");
    for (const input of [quantity, unit, rate]) {
      input.setAttribute("aria-describedby", `cost-${sequence}-error`);
    }
  } else if (sectionName === "labor") {
    const workers = appendNumberField("Jumlah pekerja", "workers");
    const hourlyRate = appendNumberField("Tarif per jam (Rp)", "hourlyRate");
    const duration = appendNumberField("Durasi alokasi (jam)", "duration");
    const rateHelp = createElement(
      "p",
      "field-help cost-row-help",
      "Tarif per jam = gaji sebulan / jam kerja sebulan.",
    );
    fields.lastElementChild.append(rateHelp);
    const note = appendTextField("Catatan konversi (opsional)", "conversionNote");
    for (const input of [workers, hourlyRate, duration, note]) {
      input.setAttribute("aria-describedby", `cost-${sequence}-error`);
    }
  } else {
    const category = appendSelectField("Kategori", "category", [
      ["Tetap", "Tetap"],
      ["Variabel", "Variabel"],
      ["Bahan Penolong", "Bahan Penolong"],
    ]);
    const mode = appendSelectField("Mode", "mode", [
      ["alokasi", "Alokasi"],
      ["langsung", "Langsung"],
    ]);
    const allocationFields = createElement("div", "cost-row-subfields bop-allocation-fields");
    const directFields = createElement("div", "cost-row-subfields bop-direct-fields");
    for (const [labelText, role, type, placeholder] of [
      ["Total biaya periode (Rp)", "periodCost", "number", ""],
      ["Dasar alokasi", "basis", "text", "cup, jam, kg"],
      ["Jumlah dasar periode", "periodQuantity", "number", ""],
      ["Jumlah dasar sesi", "sessionQuantity", "number", ""],
    ]) {
      const field = createCostField({
        labelText,
        id: `cost-${sequence}-${role}`,
        type,
        placeholder,
      });
      field.input.dataset.role = role;
      allocationFields.append(field.field);
    }
    const calculatedRate = createElement(
      "p",
      "calculated-rate",
      "Tarif BOP: —",
    );
    calculatedRate.dataset.role = "calculatedRate";
    allocationFields.append(calculatedRate);
    for (const [labelText, role, type] of [
      ["Nominal langsung (Rp)", "directAmount", "number"],
      ["Keterangan", "note", "text"],
    ]) {
      const field = createCostField({
        labelText,
        id: `cost-${sequence}-${role}`,
        type,
      });
      field.input.dataset.role = role;
      directFields.append(field.field);
    }
    fields.append(allocationFields, directFields);
    mode.addEventListener("change", () => syncOverheadRowMode(row));
    category.setAttribute("aria-describedby", `cost-${sequence}-error`);
    mode.setAttribute("aria-describedby", `cost-${sequence}-error`);
    syncOverheadRowMode(row);
  }

  const subtotal = createElement("p", "row-subtotal");
  subtotal.append(
    createElement("span", "", "Subtotal"),
    createElement("output", "", "—"),
  );
  subtotal.lastElementChild.className = "row-subtotal-value";

  const error = createElement("p", "field-error");
  error.id = `cost-${sequence}-error`;
  error.hidden = true;
  error.setAttribute("role", "alert");
  nameField.input.setAttribute("aria-describedby", error.id);

  row.append(heading, fields, subtotal, error);
  config.list.append(row);

  for (const numericInput of row.querySelectorAll("[data-number-input]")) {
    numericInput.addEventListener("input", (event) => {
      handleNumberInputEdit(numericInput, event);
    });
  }
  row.addEventListener("input", updateCostSummaries);
  row.addEventListener("change", updateCostSummaries);
  removeButton.addEventListener("click", () => {
    row.remove();
    updateCostSummaries();
    markDraftDirty();
  });
  updateCostSummaries();
}

function syncOverheadRowMode(row) {
  const mode = row.querySelector('[data-role="mode"]')?.value;
  const allocationFields = row.querySelector(".bop-allocation-fields");
  const directFields = row.querySelector(".bop-direct-fields");
  if (allocationFields && directFields) {
    allocationFields.hidden = mode !== "alokasi";
    directFields.hidden = mode !== "langsung";
  }
}

function updateCostSummaries() {
  const entries = { materials: [], labor: [], overhead: [] };
  const validRowCounts = { materials: 0, labor: 0, overhead: 0 };
  let allValid = true;
  let firstValidationMessage = "";

  for (const [sectionName, config] of Object.entries(costSectionConfig)) {
    for (const [index, row] of [...config.list.querySelectorAll(".cost-row")].entries()) {
      const error = row.querySelector('[role="alert"]');
      const subtotal = row.querySelector(".row-subtotal-value");
      const element = (role) => row.querySelector(`[data-role="${role}"]`);
      const value = (role) => element(role)?.value.trim() ?? "";
      const numeric = (role) => {
        const input = element(role);
        return input
          ? readNumberField(input)
          : { status: "empty", value: null, raw: "" };
      };
      const number = (role) => {
        const parsed = numeric(role);
        return parsed.status === "valid" ? parsed.value : Number.NaN;
      };
      const calculationText = (role) => {
        const parsed = numeric(role);
        if (parsed.status === "valid") {
          return parsed.raw;
        }
        return parsed.status === "empty" ? "" : Number.NaN;
      };
      const numericErrorInput = [...row.querySelectorAll("[data-number-input]")]
        .find((input) => numericInputErrors.has(input));
      const numericErrorCode = numericErrorInput
        ? numericInputErrors.get(numericErrorInput)
        : null;
      const rowLabel = `${config.label} baris ${index + 1}`;
      let entry = null;
      let subtotalAmount = 0;
      let message = "";
      let isBlank = false;

      if (numericErrorCode) {
        message = getNumberErrorMessage(numericErrorCode);
      } else if (sectionName === "materials") {
        isBlank = ["name", "quantity", "unit", "rate"].every((role) => value(role) === "");
        if (!isBlank) {
          const line = calculateCostLine(
            calculationText("quantity"),
            calculationText("rate"),
          );
          if (line.status !== "valid") {
            message = `${rowLabel}: jumlah dan harga belum lengkap atau tidak valid.`;
          } else if (value("name") === "") {
            message = `${rowLabel}: nama bahan belum diisi.`;
          } else if (number("quantity") <= 0) {
            message = `${rowLabel}: jumlah harus lebih dari 0.`;
          } else if (value("unit") === "") {
            message = `${rowLabel}: satuan belum diisi.`;
          } else {
            subtotalAmount = line.subtotal;
            entry = {
              nama: value("name"),
              qty: number("quantity"),
              satuan: value("unit"),
              harga: number("rate"),
            };
          }
        }
      } else if (sectionName === "labor") {
        isBlank = ["name", "workers", "hourlyRate", "duration", "conversionNote"]
          .every((role) => value(role) === "");
        if (!isBlank) {
          const workers = number("workers");
          const hourlyRate = number("hourlyRate");
          const duration = number("duration");
          if (value("name") === "") {
            message = `${rowLabel}: posisi belum diisi.`;
          } else if (!Number.isFinite(workers) || workers <= 0) {
            message = `${rowLabel}: jumlah pekerja harus lebih dari 0.`;
          } else if (!Number.isFinite(hourlyRate) || hourlyRate < 0) {
            message = `${rowLabel}: tarif per jam harus berupa angka nol atau lebih.`;
          } else if (!Number.isFinite(duration) || duration <= 0) {
            message = `${rowLabel}: durasi alokasi harus lebih dari 0 jam.`;
          } else if (!Number.isFinite(workers * hourlyRate * duration)) {
            message = `${rowLabel}: subtotal BTKL terlalu besar.`;
          } else {
            subtotalAmount = workers * hourlyRate * duration;
            entry = {
              posisi: value("name"),
              jumlahPekerja: workers,
              tarifPerJam: hourlyRate,
              durasiJamAlokasi: duration,
              ...(value("conversionNote")
                ? { catatanKonversi: value("conversionNote") }
                : {}),
            };
          }
        }
      } else {
        isBlank = [
          "name",
          "periodCost",
          "basis",
          "periodQuantity",
          "sessionQuantity",
          "directAmount",
          "note",
        ].every((role) => value(role) === "");
        if (!isBlank) {
          const category = value("category");
          const mode = value("mode");
          if (value("name") === "") {
            message = `${rowLabel}: nama biaya belum diisi.`;
          } else if (!["Tetap", "Variabel", "Bahan Penolong"].includes(category)) {
            message = `${rowLabel}: kategori tidak valid.`;
          } else if (mode === "langsung") {
            const nominal = number("directAmount");
            if (!Number.isFinite(nominal) || nominal < 0) {
              message = `${rowLabel}: nominal langsung harus berupa angka nol atau lebih.`;
            } else if (value("note") === "") {
              message = `${rowLabel}: keterangan wajib diisi.`;
            } else {
              subtotalAmount = nominal;
              entry = {
                namaBiaya: value("name"),
                kategori: category,
                modeAlokasi: "langsung",
                nominal,
                keterangan: value("note"),
              };
            }
          } else if (mode === "alokasi") {
            const periodCost = number("periodCost");
            const periodQuantity = number("periodQuantity");
            const sessionQuantity = number("sessionQuantity");
            if (!Number.isFinite(periodCost) || periodCost < 0) {
              message = `${rowLabel}: total biaya periode harus berupa angka nol atau lebih.`;
            } else if (value("basis") === "") {
              message = `${rowLabel}: dasar alokasi belum diisi.`;
            } else if (!Number.isFinite(periodQuantity) || periodQuantity <= 0) {
              message = `${rowLabel}: jumlah dasar periode harus lebih dari 0.`;
            } else if (!Number.isFinite(sessionQuantity) || sessionQuantity <= 0) {
              message = `${rowLabel}: jumlah dasar sesi harus lebih dari 0.`;
            } else {
              const rate = periodCost / periodQuantity;
              subtotalAmount = rate * sessionQuantity;
              if (!Number.isFinite(subtotalAmount)) {
                message = `${rowLabel}: nominal alokasi terlalu besar.`;
              } else {
                entry = {
                  namaBiaya: value("name"),
                  kategori: category,
                  modeAlokasi: "alokasi",
                  totalBiayaPeriode: periodCost,
                  dasarAlokasi: value("basis"),
                  jumlahDasarPeriode: periodQuantity,
                  jumlahDasarSesi: sessionQuantity,
                };
              }
            }
            const rateOutput = row.querySelector('[data-role="calculatedRate"]');
            if (rateOutput) {
              const rate = periodCost / periodQuantity;
              rateOutput.textContent = Number.isFinite(rate)
                ? `Tarif BOP: ${rupiahFormatter.format(rate)} / ${value("basis") || "dasar"}`
                : "Tarif BOP: —";
            }
          } else {
            message = `${rowLabel}: pilih mode langsung atau alokasi.`;
          }
        }
      }

      if (isBlank && !numericErrorCode) {
        error.hidden = true;
        error.textContent = "";
        subtotal.textContent = "—";
        continue;
      }

      const inputs = [...row.querySelectorAll("[data-role]")];
      for (const input of inputs) {
        input.removeAttribute("aria-invalid");
      }
      if (message) {
        allValid = false;
        firstValidationMessage ||= message;
        if (numericErrorCode && numericErrorInput) {
          numericErrorInput.setAttribute("aria-invalid", "true");
        } else {
          for (const input of inputs) {
            input.setAttribute("aria-invalid", "true");
          }
        }
      }

      if (message) {
        error.textContent = message;
        error.hidden = false;
      } else {
        error.hidden = true;
        error.textContent = "";
      }

      subtotal.textContent = entry ? rupiahFormatter.format(subtotalAmount) : "—";
      if (!entry) {
        continue;
      }
      validRowCounts[sectionName] += 1;
      entries[sectionName].push(entry);
    }
  }

  const totals = {
    materials: calculateBBB(entries.materials),
    labor: calculateBTKL(entries.labor),
    overhead: calculateBOP(entries.overhead),
  };
  const totalsValid = Object.values(totals).every(Number.isFinite);
  if (!totalsValid) {
    allValid = false;
  }
  const missingSection = Object.entries(validRowCounts)
    .find(([, count]) => count === 0)?.[0];
  if (missingSection) {
    allValid = false;
    firstValidationMessage ||= `${costSectionConfig[missingSection].label}: minimal satu baris biaya valid harus diisi.`;
  }

  for (const [sectionName, total] of Object.entries(totals)) {
    costSectionConfig[sectionName].total.textContent = Number.isFinite(total)
      ? rupiahFormatter.format(total)
      : "Jumlah terlalu besar";
  }
  currentCostData = {
    entries,
    valid: allValid,
    errorMessage: !totalsValid
      ? "Total biaya terlalu besar untuk dihitung."
      : firstValidationMessage,
  };
  updateReceipt();
}

function syncTargetMarginError(simulationMessage = "") {
  const editCode = numericInputErrors.get(targetMargin);
  const message = editCode
    ? getNumberErrorMessage(editCode)
    : simulationMessage;
  if (message) {
    targetMargin.setAttribute("aria-invalid", "true");
    simulationError.textContent = message;
    simulationError.hidden = false;
    return;
  }
  targetMargin.removeAttribute("aria-invalid");
  simulationError.textContent = "";
  simulationError.hidden = true;
}

function resetReceipt(message) {
  receiptStatus.textContent = message;
  receiptContext.textContent = "Lengkapi data untuk melihat hasil perhitungan.";
  for (const output of Object.values(receiptOutputs)) {
    output.textContent = "—";
  }
  lossWarning.hidden = true;
  syncTargetMarginError();
}

function updateReceipt() {
  const productionValue = getCalculationNumber(productionQuantity);
  if (!validateQuantity(productionValue).valid) {
    resetReceipt("Isi jumlah produksi berupa bilangan bulat lebih dari 0.");
    return;
  }
  if (!currentCostData.valid) {
    resetReceipt(
      currentCostData.errorMessage || "Perbaiki baris biaya yang belum lengkap atau tidak valid.",
    );
    return;
  }

  const sellingPriceValue = getCalculationNumber(productPrice);
  const targetMarginValue = getCalculationNumber(targetMargin);
  const result = calculateReceipt({
    qty: productionValue,
    materials: currentCostData.entries.materials,
    labor: currentCostData.entries.labor,
    overhead: currentCostData.entries.overhead,
    sellingPrice: sellingPriceValue,
    targetMargin: targetMarginValue,
  });
  if (!result.valid) {
    resetReceipt(result.message);
    return;
  }

  receiptStatus.textContent = "";
  receiptContext.textContent = [
    businessName.value.trim(),
    businessLocation.value.trim(),
    `${productName.value.trim()} · ${productionQuantity.value} ${productUnit.value.trim()}`,
    businessPeriod.value,
  ].filter(Boolean).join(" · ");
  receiptOutputs.bbb.textContent = rupiahFormatter.format(result.bbb);
  receiptOutputs.btkl.textContent = rupiahFormatter.format(result.btkl);
  receiptOutputs.bop.textContent = rupiahFormatter.format(result.bop);
  receiptOutputs.total.textContent = rupiahFormatter.format(result.total);
  receiptOutputs.compositionBBB.textContent = `${percentageFormatter.format(result.composition.bbb)}%`;
  receiptOutputs.compositionBTKL.textContent = `${percentageFormatter.format(result.composition.btkl)}%`;
  receiptOutputs.compositionBOP.textContent = `${percentageFormatter.format(result.composition.bop)}%`;
  receiptOutputs.hpp.textContent = rupiahFormatter.format(result.hpp);
  receiptOutputs.price.textContent = rupiahFormatter.format(
    sellingPriceValue === "" ? 0 : sellingPriceValue,
  );
  receiptOutputs.margin.textContent = `${percentageFormatter.format(result.margin)}%`;
  receiptOutputs.markup.textContent = `${percentageFormatter.format(result.markup)}%`;
  lossWarning.hidden = !result.belowHpp;

  if (!result.simulationValid) {
    syncTargetMarginError(result.simulationMessage);
    receiptOutputs.simulationExact.textContent = "—";
    receiptOutputs.simulationSuggested.textContent = "—";
    return;
  }

  syncTargetMarginError();
  receiptOutputs.simulationExact.textContent = exactRupiahFormatter.format(
    result.priceSimulation.exact,
  );
  receiptOutputs.simulationSuggested.textContent = rupiahFormatter.format(
    result.priceSimulation.suggested,
  );
}

for (const [sectionName, config] of Object.entries(costSectionConfig)) {
  config.button.addEventListener("click", () => {
    addCostRow(sectionName);
    markDraftDirty();
  });
  addCostRow(sectionName);
}

const PRODUCTION_INTEGER_MESSAGE = "Jumlah produksi harus lebih dari 0 dan berupa bilangan bulat. Isi banyaknya unit yang dibuat.";

function updateProductionValidation() {
  const value = getCalculationNumber(productionQuantity);
  const valid = validateQuantity(value).valid;
  const editCode = numericInputErrors.get(productionQuantity);
  const showError = productionTouched && Boolean(editCode || !valid);
  if (showError) {
    productionQuantity.setAttribute("aria-invalid", "true");
    productionError.textContent = editCode
      ? getNumberErrorMessage(editCode)
      : PRODUCTION_INTEGER_MESSAGE;
  } else {
    productionQuantity.removeAttribute("aria-invalid");
    productionError.textContent = "";
  }
  productionError.hidden = !showError;
}

productionQuantity.addEventListener("input", (event) => {
  productionTouched = true;
  handleNumberInputEdit(productionQuantity, event);
  updateProductionValidation();
  updateReceipt();
});
productionQuantity.addEventListener("blur", () => {
  productionTouched = true;
  updateProductionValidation();
  updateReceipt();
});

targetMargin.addEventListener("input", (event) => {
  const result = handleNumberInputEdit(targetMargin, event);
  if (result.error) {
    syncTargetMarginError();
    markDraftDirty();
    return;
  }
  updateReceipt();
  markDraftDirty();
});
for (const input of [businessName, businessLocation, businessPeriod]) {
  input.addEventListener("input", updateReceipt);
  input.addEventListener("change", updateReceipt);
}

const saveCalculationButton = document.querySelector("#save-calculation");
const exportCsvButton = document.querySelector("#export-csv");
const exportJsonButton = document.querySelector("#export-json");
const chooseJsonImportButton = document.querySelector("#choose-json-import");
const importJsonInput = document.querySelector("#import-json");
const printReportButton = document.querySelector("#print-report");
const reportStatus = document.querySelector("#report-status");
const historyStatus = document.querySelector("#history-status");
const historyTableBody = document.querySelector("#history-table-body");
const historyEmpty = document.querySelector("#history-empty");
const historyPeriodFilter = document.querySelector("#history-filter-period");
const historyProductFilter = document.querySelector("#history-filter-product");
const historyCategoryFilter = document.querySelector("#history-filter-category");
const exportHistoryCsvButton = document.querySelector("#export-history-csv");
const printReportContent = document.querySelector("#print-report-content");
const reloadSampleButton = document.querySelector("#reload-sample-data");
let historyRecords = [];
let filteredHistoryRecords = [];
let skippedHistoryCount = 0;

if (
  !saveCalculationButton
  || !exportCsvButton
  || !exportJsonButton
  || !chooseJsonImportButton
  || !importJsonInput
  || !printReportButton
  || !reportStatus
  || !historyStatus
  || !historyTableBody
  || !historyEmpty
  || !historyPeriodFilter
  || !historyProductFilter
  || !historyCategoryFilter
  || !exportHistoryCsvButton
  || !printReportContent
  || !reloadSampleButton
) {
  throw new Error("Kontrol simpan, ekspor, atau riwayat tidak lengkap.");
}

function setStatus(element, message, isError = false) {
  element.textContent = message;
  element.dataset.state = isError ? "error" : "success";
}

function getCalculationData() {
  const productionValue = getCalculationNumber(productionQuantity);
  if (!validateQuantity(productionValue).valid) {
    throw new Error("Jumlah produksi harus berupa bilangan bulat lebih dari 0.");
  }
  if (!currentCostData.valid) {
    throw new Error(
      currentCostData.errorMessage
        || "Perbaiki baris biaya yang belum lengkap atau tidak valid.",
    );
  }

  const sellingPriceValue = getCalculationNumber(productPrice);
  const targetMarginValue = getCalculationNumber(targetMargin);
  const result = calculateReceipt({
    qty: productionValue,
    materials: currentCostData.entries.materials,
    labor: currentCostData.entries.labor,
    overhead: currentCostData.entries.overhead,
    sellingPrice: sellingPriceValue,
    targetMargin: targetMarginValue,
  });
  if (!result.valid) {
    throw new Error(result.message);
  }

  return normalizeCalculationData({
    schemaVersion: 1,
    usaha: {
      nama: businessName.value,
      lokasi: businessLocation.value,
      periode: businessPeriod.value,
    },
    produk: {
      id: currentProduct.id,
      nama: productName.value,
      satuan: productUnit.value,
      foto: getProductPhotoPath(currentProduct.id),
      hargaJual: Number(sellingPriceValue),
    },
    qtyProduksi: Number(productionValue),
    bahan: currentCostData.entries.materials,
    btkl: currentCostData.entries.labor,
    bop: currentCostData.entries.overhead,
  });
}

function downloadFile(content, type, filename) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function setFilterOptions(select, defaultLabel, options, selectedValue) {
  select.replaceChildren(new Option(defaultLabel, ""));
  for (const [value, label] of options) {
    select.append(new Option(label, value));
  }
  select.value = options.some(([value]) => value === selectedValue)
    ? selectedValue
    : "";
}

function renderHistory(history, skippedCount = 0) {
  historyRecords = history;
  skippedHistoryCount = skippedCount;
  const selectedPeriod = historyPeriodFilter.value;
  const selectedProduct = historyProductFilter.value;
  const selectedCategory = historyCategoryFilter.value;
  const periods = [...new Set(history.map((record) => record.usaha.periode))]
    .sort((left, right) => right.localeCompare(left));
  const productsInHistory = new Map(
    history.map((record) => [record.produk.id, record.produk.nama]),
  );
  const categories = [...new Set(
    history.map((record) => getProductCategory(record.produk.id) ?? "Lainnya"),
  )].sort();

  setFilterOptions(
    historyPeriodFilter,
    "Semua periode",
    periods.map((value) => [value, value]),
    selectedPeriod,
  );
  setFilterOptions(
    historyProductFilter,
    "Semua produk",
    [...productsInHistory],
    selectedProduct,
  );
  setFilterOptions(
    historyCategoryFilter,
    "Semua kategori",
    categories.map((value) => [value, value]),
    selectedCategory,
  );
  updateHistoryTable();
}

function updateHistoryTable() {
  filteredHistoryRecords = filterHistoryRecords(historyRecords, {
    period: historyPeriodFilter.value,
    productId: historyProductFilter.value,
    category: historyCategoryFilter.value,
  });
  historyTableBody.replaceChildren();
  historyEmpty.hidden = filteredHistoryRecords.length > 0;
  exportHistoryCsvButton.disabled = filteredHistoryRecords.length === 0;

  for (const record of filteredHistoryRecords) {
    const summary = getHistorySummary(record);
    const row = document.createElement("tr");
    const cells = [
      [summary.periode, false],
      [summary.produk, false],
      [summary.kategori, false],
      [summary.jumlahProduksi, true],
      [rupiahFormatter.format(summary.totalBBB), true],
      [rupiahFormatter.format(summary.totalBTKL), true],
      [rupiahFormatter.format(summary.totalBOP), true],
      [rupiahFormatter.format(summary.totalBiayaProduksi), true],
      [rupiahFormatter.format(summary.hppPerUnit), true],
      [rupiahFormatter.format(summary.hargaJual), true],
      [`${percentageFormatter.format(summary.margin)}%`, true],
    ];
    for (const [text, numeric] of cells) {
      const cell = createElement("td", numeric ? "numeric-cell" : "", String(text));
      row.append(cell);
    }

    const actions = createElement("td", "history-row-actions");
    const loadButton = createElement("button", "history-load-button", "Muat");
    loadButton.type = "button";
    loadButton.addEventListener("click", () => {
      try {
        applyCalculationData(record);
        setStatus(reportStatus, "Perhitungan dari riwayat berhasil dimuat.");
      } catch (error) {
        setStatus(reportStatus, error.message, true);
      }
    });
    const deleteButton = createElement(
      "button",
      "history-load-button history-delete-button",
      "Hapus",
    );
    deleteButton.type = "button";
    deleteButton.setAttribute("aria-label", `Hapus ${record.produk.nama} periode ${record.usaha.periode}`);
    deleteButton.addEventListener("click", () => {
      if (!window.confirm(`Hapus perhitungan ${record.produk.nama} periode ${record.usaha.periode}?`)) {
        return;
      }
      try {
        const result = deleteCalculationHistoryRecord(record, window.localStorage);
        renderHistory(result.records, result.skippedCount);
        setStatus(reportStatus, "Record riwayat berhasil dihapus.");
      } catch (error) {
        setStatus(reportStatus, error.message, true);
      }
    });
    actions.append(loadButton, deleteButton);
    row.append(actions);
    historyTableBody.append(row);
  }

  const countMessage = historyRecords.length === 0
    ? "Belum ada perhitungan tersimpan."
    : `Menampilkan ${filteredHistoryRecords.length} dari ${historyRecords.length} perhitungan.`;
  historyStatus.textContent = skippedHistoryCount > 0
    ? `${countMessage} ${skippedHistoryCount} record rusak dilewati.`
    : countMessage;
  historyStatus.dataset.state = skippedHistoryCount > 0 ? "error" : "success";
}

for (const filter of [
  historyPeriodFilter,
  historyProductFilter,
  historyCategoryFilter,
]) {
  filter.addEventListener("change", () => updateHistoryTable());
}

function createPrintTable(headers, rows) {
  const table = createElement("table", "report-table");
  const head = document.createElement("thead");
  const headingRow = document.createElement("tr");
  for (const header of headers) {
    headingRow.append(createElement("th", "", header));
  }
  head.append(headingRow);
  const body = document.createElement("tbody");
  for (const values of rows) {
    const row = document.createElement("tr");
    for (const value of values) {
      row.append(createElement("td", "", String(value)));
    }
    body.append(row);
  }
  table.append(head, body);
  return table;
}

function renderPrintReport(records) {
  printReportContent.replaceChildren();
  const business = records[0]?.usaha ?? {
    nama: businessName.value,
    lokasi: businessLocation.value,
    periode: businessPeriod.value,
  };
  const header = createElement("header", "print-report-header");
  const logo = document.createElement("img");
  logo.src = logoUrl;
  logo.alt = "Logo Kopi Pusat Kota";
  const identity = document.createElement("div");
  identity.append(
    createElement("h1", "", "Laporan Harga Pokok Produksi"),
    createElement("h2", "", business.nama),
    createElement("p", "", business.lokasi),
    createElement("p", "", `Periode laporan: ${business.periode}`),
  );
  header.append(logo, identity);
  printReportContent.append(header);

  const summaries = records.map(getHistorySummary);
  printReportContent.append(createElement("h2", "", "Tabel ringkasan"));
  printReportContent.append(createPrintTable(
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
    summaries.map((summary) => [
      summary.periode,
      summary.produk,
      summary.kategori,
      summary.jumlahProduksi,
      rupiahFormatter.format(summary.totalBBB),
      rupiahFormatter.format(summary.totalBTKL),
      rupiahFormatter.format(summary.totalBOP),
      rupiahFormatter.format(summary.totalBiayaProduksi),
      rupiahFormatter.format(summary.hppPerUnit),
      rupiahFormatter.format(summary.hargaJual),
      `${percentageFormatter.format(summary.margin)}%`,
    ]),
  ));

  for (const record of records) {
    const detail = createElement("section", "print-report-detail");
    detail.append(
      createElement("h3", "", `Rincian biaya — ${record.produk.nama}`),
      createElement(
        "p",
        "",
        `${record.usaha.periode} · Produksi ${record.qtyProduksi} ${record.produk.satuan}`,
      ),
    );
    const lines = [];
    for (const item of record.bahan) {
      lines.push([
        "BBB",
        item.nama,
        `${item.qty} ${item.satuan}`,
        rupiahFormatter.format(item.harga),
        rupiahFormatter.format(item.qty * item.harga),
        "",
      ]);
    }
    for (const item of record.btkl) {
      lines.push([
        "BTKL",
        item.posisi,
        `${item.jumlahPekerja} pekerja x ${item.durasiJamAlokasi} jam`,
        `${rupiahFormatter.format(item.tarifPerJam)} / jam`,
        rupiahFormatter.format(
          item.jumlahPekerja * item.tarifPerJam * item.durasiJamAlokasi,
        ),
        item.catatanKonversi ?? "",
      ]);
    }
    for (const item of record.bop) {
      const allocated = item.modeAlokasi === "alokasi";
      const rate = allocated
        ? item.totalBiayaPeriode / item.jumlahDasarPeriode
        : null;
      lines.push([
        `BOP · ${item.kategori} · ${item.modeAlokasi}`,
        item.namaBiaya,
        allocated
          ? `${item.jumlahDasarSesi} ${item.dasarAlokasi}`
          : "Langsung",
        rate === null
          ? "—"
          : `${rupiahFormatter.format(rate)} / ${item.dasarAlokasi}`,
        rupiahFormatter.format(
          allocated ? rate * item.jumlahDasarSesi : item.nominal,
        ),
        allocated
          ? `${rupiahFormatter.format(item.totalBiayaPeriode)} / ${item.jumlahDasarPeriode}`
          : item.keterangan,
      ]);
    }
    detail.append(createPrintTable(
      ["Komponen", "Nama", "Jumlah/dasar", "Tarif", "Subtotal", "Keterangan"],
      lines,
    ));
    printReportContent.append(detail);
  }

  printReportContent.append(createElement(
    "p",
    "print-report-disclaimer",
    "Data biaya merupakan simulasi/estimasi harga pasar.",
  ));
  printReportContent.hidden = false;
}

function applyCalculationData(value) {
  const data = normalizeCalculationData(value);
  const product = products.find((item) => item.id === data.produk.id);
  if (!product) {
    throw new Error("Produk pada berkas tidak tersedia di kalkulator ini.");
  }

  if (uploadedImageUrl) {
    URL.revokeObjectURL(uploadedImageUrl);
    uploadedImageUrls.delete(uploadedImageUrl);
  }
  uploadedImageUrl = null;
  currentProduct = product;
  productSelect.value = data.produk.id;
  businessName.value = data.usaha.nama;
  businessLocation.value = data.usaha.lokasi;
  businessPeriod.value = data.usaha.periode;
  productName.value = data.produk.nama;
  productUnit.value = data.produk.satuan;
  setNumberFieldValue(productPrice, data.produk.hargaJual);
  syncProductPriceError();
  numericInputErrors.delete(targetMargin);
  productUpload.value = "";
  photoStatus.textContent = "";
  setProductPhoto(`./${data.produk.foto}`, data.produk.nama);
  editedProducts.set(product.id, {
    name: data.produk.nama,
    unit: data.produk.satuan,
    price: getRawNumberField(productPrice),
    uploadedImageUrl: null,
    image: `./${data.produk.foto}`,
  });

  for (const [sectionName, items] of [
    ["materials", data.bahan],
    ["labor", data.btkl],
    ["overhead", data.bop],
  ]) {
    const config = costSectionConfig[sectionName];
    config.list.replaceChildren();
    costRowCounters[sectionName] = 0;
    for (const item of items) {
      addCostRow(sectionName);
      const row = config.list.lastElementChild;
      setCostRowValues(row, sectionName, item);
    }
  }

  setNumberFieldValue(productionQuantity, data.qtyProduksi);
  productionTouched = false;
  updateProductionValidation();
  updateCostSummaries();
  draftDirty = false;
  formSource = "loaded";
  persistDraft();
}

function setCostRowValues(row, sectionName, item) {
  const set = (role, value) => {
    const input = row.querySelector(`[data-role="${role}"]`);
    if (!input) {
      return;
    }
    if (input.dataset.numberInput) {
      setNumberFieldValue(input, value ?? "");
    } else {
      input.value = value === undefined ? "" : String(value);
    }
  };
  set("name", sectionName === "labor" ? item.posisi : sectionName === "overhead" ? item.namaBiaya : item.nama);
  if (sectionName === "materials") {
    set("quantity", item.qty);
    set("unit", item.satuan);
    set("rate", item.harga);
  } else if (sectionName === "labor") {
    set("workers", item.jumlahPekerja);
    set("hourlyRate", item.tarifPerJam);
    set("duration", item.durasiJamAlokasi);
    set("conversionNote", item.catatanKonversi);
  } else {
    set("category", item.kategori);
    set("mode", item.modeAlokasi);
    set("periodCost", item.totalBiayaPeriode);
    set("basis", item.dasarAlokasi);
    set("periodQuantity", item.jumlahDasarPeriode);
    set("sessionQuantity", item.jumlahDasarSesi);
    set("directAmount", item.nominal);
    set("note", item.keterangan);
    syncOverheadRowMode(row);
  }
}

function readDraftRow(row, sectionName) {
  const roles = sectionName === "materials"
    ? ["name", "quantity", "unit", "rate"]
    : sectionName === "labor"
      ? ["name", "workers", "hourlyRate", "duration", "conversionNote"]
      : [
        "name",
        "category",
        "mode",
        "periodCost",
        "basis",
        "periodQuantity",
        "sessionQuantity",
        "directAmount",
        "note",
      ];
  return Object.fromEntries(roles.map((role) => {
    const input = row.querySelector(`[data-role="${role}"]`);
    if (!input) {
      return [role, ""];
    }
    return [role, input.dataset.numberInput ? getRawNumberField(input) : input.value];
  }));
}

function getCalculationDraft() {
  const rows = {};
  for (const [sectionName, config] of Object.entries(costSectionConfig)) {
    rows[sectionName] = [...config.list.querySelectorAll(".cost-row")]
      .map((row) => readDraftRow(row, sectionName));
  }
  return {
    draftVersion: 1,
    productId: currentProduct.id,
    dirty: draftDirty,
    fields: {
      businessName: businessName.value,
      businessLocation: businessLocation.value,
      businessPeriod: businessPeriod.value,
      productName: productName.value,
      productUnit: productUnit.value,
      productPrice: getRawNumberField(productPrice),
      productionQuantity: getRawNumberField(productionQuantity),
      targetMargin: getRawNumberField(targetMargin),
    },
    rows,
  };
}

function showDraftError(error) {
  draftStatus.textContent = error.message;
  draftStatus.dataset.state = "error";
}

function persistDraft() {
  if (!draftReady) {
    return;
  }
  try {
    saveCalculationDraft(getCalculationDraft(), window.sessionStorage);
    draftStatus.textContent = "";
    delete draftStatus.dataset.state;
  } catch (error) {
    showDraftError(error);
  }
}

function markDraftDirty() {
  if (!draftReady) {
    return;
  }
  draftDirty = true;
  formSource = "user";
  persistDraft();
}

function restoreDraft(draft) {
  const product = products.find((item) => item.id === draft.productId);
  if (!product) {
    throw new Error("Produk pada draft tidak tersedia di kalkulator ini.");
  }

  if (uploadedImageUrl) {
    URL.revokeObjectURL(uploadedImageUrl);
    uploadedImageUrls.delete(uploadedImageUrl);
  }
  uploadedImageUrl = null;
  currentProduct = product;
  productSelect.value = product.id;
  businessName.value = draft.fields.businessName;
  businessLocation.value = draft.fields.businessLocation;
  businessPeriod.value = draft.fields.businessPeriod;
  productName.value = draft.fields.productName;
  productUnit.value = draft.fields.productUnit;
  setNumberFieldValue(productPrice, draft.fields.productPrice);
  syncProductPriceError();
  setNumberFieldValue(productionQuantity, draft.fields.productionQuantity);
  setNumberFieldValue(targetMargin, draft.fields.targetMargin);
  productUpload.value = "";
  photoStatus.textContent = "";
  setProductPhoto(product.image, productName.value);
  editedProducts.set(product.id, {
    name: productName.value,
    unit: productUnit.value,
    price: getRawNumberField(productPrice),
    uploadedImageUrl: null,
    image: product.image,
  });

  for (const [sectionName, config] of Object.entries(costSectionConfig)) {
    config.list.replaceChildren();
    costRowCounters[sectionName] = 0;
    for (const item of draft.rows[sectionName]) {
      addCostRow(sectionName);
      const row = config.list.lastElementChild;
      for (const [role, value] of Object.entries(item)) {
        const input = row.querySelector(`[data-role="${role}"]`);
        if (!input) {
          continue;
        }
        if (input.dataset.numberInput) {
          setNumberFieldValue(input, value);
        } else {
          input.value = value;
        }
      }
      if (sectionName === "overhead") {
        syncOverheadRowMode(row);
      }
    }
  }

  draftDirty = draft.dirty;
  formSource = draft.dirty ? "user" : "empty";
  productionTouched = false;
  updateProductionValidation();
  updateCostSummaries();
  updateReceipt();
}

function resetForProduct(product) {
  if (uploadedImageUrl) {
    URL.revokeObjectURL(uploadedImageUrl);
    uploadedImageUrls.delete(uploadedImageUrl);
  }
  uploadedImageUrl = null;
  editedProducts.clear();
  currentProduct = product;
  productSelect.value = product.id;
  productName.value = product.name;
  productUnit.value = product.unit;
  setNumberFieldValue(productPrice, product.price);
  syncProductPriceError();
  numericInputErrors.delete(targetMargin);
  productUpload.value = "";
  photoStatus.textContent = "";
  setProductPhoto(product.image, product.name);

  for (const [sectionName, config] of Object.entries(costSectionConfig)) {
    config.list.replaceChildren();
    costRowCounters[sectionName] = 0;
    addCostRow(sectionName);
  }
  setNumberFieldValue(productionQuantity, "");
  draftDirty = false;
  formSource = "empty";
  productionTouched = false;
  updateProductionValidation();
  updateCostSummaries();
  updateReceipt();
  persistDraft();
}

const demoReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let demoToastHideTimer = 0;
let demoToastRemoveTimer = 0;

function hideDemoToast() {
  window.clearTimeout(demoToastHideTimer);
  if (demoToast.hidden) {
    return;
  }
  demoToast.classList.remove("is-visible");
  window.clearTimeout(demoToastRemoveTimer);
  demoToastRemoveTimer = window.setTimeout(() => {
    demoToast.hidden = true;
  }, demoReducedMotion.matches ? 0 : 220);
}

function showDemoToast(message) {
  window.clearTimeout(demoToastHideTimer);
  window.clearTimeout(demoToastRemoveTimer);
  demoToastMessage.textContent = message;
  demoToast.hidden = false;
  demoToast.classList.remove("is-visible");
  void demoToast.offsetWidth;
  demoToast.classList.add("is-visible");
  demoToastHideTimer = window.setTimeout(hideDemoToast, 4000);
}

function applyDemoData(productId) {
  const demo = getDemoCalculation(productId, {
    nama: businessName.value,
    lokasi: businessLocation.value,
  });
  const product = products.find((item) => item.id === demo.produk.id);
  if (!product) {
    throw new Error("Produk data demo tidak tersedia di kalkulator ini.");
  }

  if (uploadedImageUrl) {
    URL.revokeObjectURL(uploadedImageUrl);
    uploadedImageUrls.delete(uploadedImageUrl);
  }
  uploadedImageUrl = null;
  currentProduct = product;
  productSelect.value = demo.produk.id;
  businessPeriod.value = demo.usaha.periode;
  productName.value = demo.produk.nama;
  productUnit.value = demo.produk.satuan;
  setNumberFieldValue(productPrice, demo.produk.hargaJual);
  syncProductPriceError();
  numericInputErrors.delete(targetMargin);
  productUpload.value = "";
  photoStatus.textContent = "";
  setProductPhoto(product.image, demo.produk.nama);
  editedProducts.set(product.id, {
    name: demo.produk.nama,
    unit: demo.produk.satuan,
    price: getRawNumberField(productPrice),
    uploadedImageUrl: null,
    image: product.image,
  });

  for (const [sectionName, items] of [
    ["materials", demo.bahan],
    ["labor", demo.btkl],
    ["overhead", demo.bop],
  ]) {
    const config = costSectionConfig[sectionName];
    config.list.replaceChildren();
    costRowCounters[sectionName] = 0;
    for (const item of items) {
      addCostRow(sectionName);
      setCostRowValues(config.list.lastElementChild, sectionName, item);
    }
  }

  setNumberFieldValue(productionQuantity, demo.qtyProduksi);
  productionTouched = false;
  updateProductionValidation();
  updateCostSummaries();
  draftDirty = false;
  formSource = "demo";
  persistDraft();
  return demo;
}

demoButton.addEventListener("click", () => {
  const selectedProduct = products.find((product) => product.id === productSelect.value)
    ?? currentProduct;
  if (shouldConfirmDemoReplacement(draftDirty)) {
    const confirmed = window.confirm(
      `Isian yang belum disimpan akan diganti dengan data demo ${selectedProduct.name}. Lanjutkan?`,
    );
    if (!confirmed) {
      return;
    }
  }

  try {
    const demo = applyDemoData(selectedProduct.id);
    showDemoToast(getDemoNotificationMessage(demo.produk.id));
  } catch (error) {
    showDraftError(error);
  }
});

demoToastClose.addEventListener("click", hideDemoToast);

function removeProductQuery() {
  const url = new URL(window.location.href);
  url.searchParams.delete("produk");
  window.history.replaceState(
    null,
    "",
    `${url.pathname}${url.search}${url.hash}`,
  );
}

function initializeDraft() {
  let draft;
  try {
    draft = loadCalculationDraft(window.sessionStorage);
  } catch (error) {
    showDraftError(error);
    return;
  }

  const requestedProductId = new URLSearchParams(window.location.search).get("produk");
  const requestedProduct = products.find(
    (item) => item.id === requestedProductId,
  );
  draftReady = true;

  if (requestedProductId && !requestedProduct) {
    if (draft) {
      try {
        restoreDraft(draft);
      } catch (error) {
        showDraftError(error);
        return;
      }
    }
    showDraftError(new Error("Produk dari tautan menu tidak tersedia."));
    return;
  }

  if (draft && requestedProduct && draft.productId !== requestedProduct.id && draft.dirty) {
    const confirmed = window.confirm(
      `Isian untuk produk lain belum disimpan. Ganti dengan ${requestedProduct.name}?`,
    );
    if (!confirmed) {
      restoreDraft(draft);
      removeProductQuery();
      return;
    }
    resetForProduct(requestedProduct);
    return;
  }

  if (draft && (!requestedProduct || draft.productId === requestedProduct.id)) {
    try {
      restoreDraft(draft);
    } catch (error) {
      showDraftError(error);
    }
    return;
  }

  if (requestedProduct) {
    resetForProduct(requestedProduct);
  }
}

saveCalculationButton.addEventListener("click", () => {
  try {
    const history = saveCalculationHistory(getCalculationData(), window.localStorage);
    renderHistory(history);
    draftDirty = false;
    persistDraft();
    setStatus(reportStatus, "Perhitungan berhasil disimpan di perangkat ini.");
  } catch (error) {
    setStatus(reportStatus, error.message, true);
  }
});

exportJsonButton.addEventListener("click", () => {
  try {
    const json = serializeCalculationJSON(getCalculationData());
    downloadFile(json, "application/json;charset=utf-8", `puskot-hpp-${new Date().toISOString().slice(0, 10)}.json`);
    setStatus(reportStatus, "Berkas JSON berhasil diekspor.");
  } catch (error) {
    setStatus(reportStatus, error.message, true);
  }
});

exportCsvButton.addEventListener("click", () => {
  try {
    const csv = createCalculationCSV(getCalculationData());
    downloadFile(csv, "text/csv;charset=utf-8", `puskot-hpp-${new Date().toISOString().slice(0, 10)}.csv`);
    setStatus(reportStatus, "Berkas CSV berhasil diekspor.");
  } catch (error) {
    setStatus(reportStatus, error.message, true);
  }
});

exportHistoryCsvButton.addEventListener("click", () => {
  try {
    const csv = createCalculationHistoryCSV(filteredHistoryRecords);
    downloadFile(
      csv,
      "text/csv;charset=utf-8",
      `puskot-riwayat-${new Date().toISOString().slice(0, 10)}.csv`,
    );
    setStatus(
      reportStatus,
      `${filteredHistoryRecords.length} ringkasan dan rinciannya berhasil diekspor.`,
    );
  } catch (error) {
    setStatus(reportStatus, error.message, true);
  }
});

chooseJsonImportButton.addEventListener("click", () => importJsonInput.click());
importJsonInput.addEventListener("change", async () => {
  const [file] = importJsonInput.files ?? [];
  if (!file) {
    return;
  }
  if (file.size > 1_000_000) {
    setStatus(reportStatus, "Ukuran berkas JSON melebihi batas 1 MB.", true);
    importJsonInput.value = "";
    return;
  }

  try {
    const data = parseCalculationJSON(await file.text());
    if (!products.some((product) => product.id === data.produk.id)) {
      throw new Error("Produk pada berkas tidak tersedia di kalkulator ini.");
    }
    applyCalculationData(data);
    setStatus(reportStatus, "Berkas JSON berhasil dimuat.");
  } catch (error) {
    setStatus(reportStatus, error.message, true);
  } finally {
    importJsonInput.value = "";
  }
});

form.addEventListener("input", (event) => {
  if (event.target === productSelect) {
    return;
  }
  markDraftDirty();
});
form.addEventListener("change", (event) => {
  if (event.target === productSelect && (formSource === "demo" || formSource === "empty")) {
    return;
  }
  markDraftDirty();
});

printReportButton.addEventListener("click", () => {
  try {
    renderPrintReport(filteredHistoryRecords);
    window.print();
  } catch (error) {
    printReportContent.hidden = true;
    setStatus(reportStatus, error.message, true);
  }
});

window.addEventListener("afterprint", () => {
  printReportContent.hidden = true;
});

reloadSampleButton.addEventListener("click", () => {
  if (!window.confirm("Muat ulang data contoh? Riwayat saat ini akan diganti dengan empat data simulasi.")) {
    return;
  }
  try {
    renderHistory(reloadSampleHistory(window.localStorage));
    setStatus(reportStatus, "Empat data contoh berhasil dimuat ulang.");
  } catch (error) {
    setStatus(reportStatus, error.message, true);
  }
});

try {
  const result = seedSampleHistory(window.localStorage);
  renderHistory(result.history, result.skippedCount);
  if (result.seeded) {
    historyStatus.textContent = "Empat data contoh Desember 2026 berhasil dimuat.";
  }
} catch (error) {
  historyTableBody.replaceChildren();
  historyEmpty.hidden = false;
  exportHistoryCsvButton.disabled = true;
  setStatus(historyStatus, error.message, true);
}

initializeDraft();
