import test from "node:test";
import assert from "node:assert/strict";
import {
  applyNumberInputEdit,
  formatNumberDisplay,
  parseNumberInput,
} from "../js/number-format.js";

function assertValid(parsed, raw, value) {
  assert.equal(parsed.status, "valid");
  assert.equal(parsed.raw, raw);
  assert.equal(parsed.value, value);
  assert.equal(parsed.code, null);
}

function assertInvalid(parsed, code) {
  assert.equal(parsed.status, "invalid");
  assert.equal(parsed.value, null);
  assert.equal(parsed.raw, null);
  assert.equal(parsed.code, code);
}

test("formatNumberDisplay memformat angka dan string mentah ke notasi Indonesia", () => {
  assert.equal(formatNumberDisplay(1500000), "1.500.000");
  assert.equal(formatNumberDisplay(1500.5), "1.500,5");
  assert.equal(formatNumberDisplay(0), "0");
  assert.equal(formatNumberDisplay(0.5), "0,5");
  assert.equal(formatNumberDisplay(1500000000), "1.500.000.000");
  assert.equal(formatNumberDisplay("1500"), "1.500");
  assert.equal(formatNumberDisplay("1500.5"), "1.500,5");
  assert.equal(formatNumberDisplay("1500.50"), "1.500,50");
  assert.equal(formatNumberDisplay("1500."), "1.500,");
  assert.equal(formatNumberDisplay("0005"), "5");
  assert.equal(formatNumberDisplay("00"), "0");
  assert.equal(formatNumberDisplay("00.5"), "0,5");
  assert.equal(formatNumberDisplay(1e-7), "0,0000001");
  assert.equal(formatNumberDisplay(1e21), "1.000.000.000.000.000.000.000");
});

test("formatNumberDisplay mengembalikan string kosong untuk nilai kosong atau tidak valid", () => {
  for (const value of [
    "",
    null,
    undefined,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    -5,
    "abc",
    "1,5",
    "Rp 1.500",
    " ",
    "1e3",
  ]) {
    assert.equal(formatNumberDisplay(value), "", `nilai ${String(value)}`);
  }
});

test("parseNumberInput membaca notasi Indonesia dan menormalkan nol depan", () => {
  assertValid(parseNumberInput("0"), "0", 0);
  assertValid(parseNumberInput("0,5"), "0.5", 0.5);
  assertValid(parseNumberInput("1500"), "1500", 1500);
  assertValid(parseNumberInput("1.500"), "1500", 1500);
  assertValid(parseNumberInput("1.500,5"), "1500.5", 1500.5);
  assertValid(parseNumberInput("1500000"), "1500000", 1500000);
  assertValid(parseNumberInput("1.500.000.000"), "1500000000", 1500000000);
  assertValid(parseNumberInput("1,500"), "1.500", 1.5);
  assertValid(parseNumberInput("0005"), "5", 5);
  assertValid(parseNumberInput("00"), "0", 0);
  assertValid(parseNumberInput("00,50"), "0.50", 0.5);
  assertValid(parseNumberInput("1.500,50"), "1500.50", 1500.5);
});

test("parseNumberInput mengabaikan spasi luar dan prefiks Rp", () => {
  assertValid(parseNumberInput("  Rp 1.500.000  "), "1500000", 1500000);
  assertValid(parseNumberInput("Rp1.500.000"), "1500000", 1500000);
  assertValid(parseNumberInput("rp 1.500,50"), "1500.50", 1500.5);
  assertValid(parseNumberInput("Rp 0"), "0", 0);
  assertValid(parseNumberInput("1.500.000,50"), "1500000.50", 1500000.5);
});

test("parseNumberInput menangani status empty, incomplete, dan kode invalid", () => {
  assert.deepEqual(parseNumberInput(""), {
    status: "empty",
    value: null,
    raw: "",
    code: null,
  });
  assert.deepEqual(parseNumberInput("   "), {
    status: "empty",
    value: null,
    raw: "",
    code: null,
  });
  assert.deepEqual(parseNumberInput("1.500,", { allowDecimal: true }), {
    status: "incomplete",
    value: null,
    raw: "1500.",
    code: null,
  });
  assert.deepEqual(parseNumberInput("000,"), {
    status: "incomplete",
    value: null,
    raw: "0.",
    code: null,
  });

  for (const text of [
    "Rp",
    "Rp ",
    "1,500.00",
    "1.5",
    "12.34.567",
    "1.5000",
    "1,5,3",
    "1.500.",
    "abc",
    "-5",
    "1 000",
    ".",
    ",",
    "Rp abc",
    "1Rp500",
  ]) {
    assertInvalid(parseNumberInput(text), "format");
  }

  assertInvalid(parseNumberInput("9".repeat(400)), "not_finite");
  assertInvalid(parseNumberInput("1".repeat(400) + ","), "not_finite");
});

test("parseNumberInput menolak desimal saat allowDecimal false", () => {
  assertValid(parseNumberInput("1500", { allowDecimal: false }), "1500", 1500);
  assertValid(parseNumberInput("1.500", { allowDecimal: false }), "1500", 1500);
  assertValid(parseNumberInput("Rp 1.500", { allowDecimal: false }), "1500", 1500);
  assertInvalid(parseNumberInput("1,5", { allowDecimal: false }), "decimal_not_allowed");
  assertInvalid(parseNumberInput("1.500,5", { allowDecimal: false }), "decimal_not_allowed");
  assertInvalid(parseNumberInput("1,500.00", { allowDecimal: false }), "decimal_not_allowed");
  assertInvalid(parseNumberInput("1.500,", { allowDecimal: false }), "decimal_not_allowed");
});

test("applyNumberInputEdit mempertahankan kursor saat mengetik di akhir dan tengah", () => {
  const atEnd = applyNumberInputEdit({
    previousValue: "1.500",
    nextValue: "1.5000",
    selectionStart: 6,
    selectionEnd: 6,
    inputType: "insertText",
  });
  assert.equal(atEnd.value, "15.000");
  assert.equal(atEnd.selectionStart, 6);
  assert.equal(atEnd.selectionEnd, 6);
  assert.equal(atEnd.status, "valid");
  assert.equal(atEnd.raw, "15000");
  assert.equal(atEnd.error, null);

  const middle = applyNumberInputEdit({
    previousValue: "1.500",
    nextValue: "12.500",
    selectionStart: 2,
    selectionEnd: 2,
    inputType: "insertText",
  });
  assert.equal(middle.value, "12.500");
  assert.equal(middle.selectionStart, 2);
  assert.equal(middle.selectionEnd, 2);
  assert.equal(middle.raw, "12500");
  assert.equal(middle.error, null);
});

test("applyNumberInputEdit menangani Backspace dan Delete di sekitar titik ribuan", () => {
  const backspaceAfterDot = applyNumberInputEdit({
    previousValue: "1.500",
    nextValue: "1500",
    selectionStart: 1,
    selectionEnd: 1,
    inputType: "deleteContentBackward",
  });
  assert.equal(backspaceAfterDot.value, "500");
  assert.equal(backspaceAfterDot.selectionStart, 0);
  assert.equal(backspaceAfterDot.selectionEnd, 0);
  assert.equal(backspaceAfterDot.raw, "500");
  assert.equal(backspaceAfterDot.error, null);

  const backspaceAfterDotDefault = applyNumberInputEdit({
    previousValue: "1.500",
    nextValue: "1500",
    selectionStart: 1,
    selectionEnd: 1,
  });
  assert.equal(backspaceAfterDotDefault.value, "500");
  assert.equal(backspaceAfterDotDefault.selectionStart, 0);

  const backspaceTwo = applyNumberInputEdit({
    previousValue: "10.000",
    nextValue: "10000",
    selectionStart: 2,
    selectionEnd: 2,
    inputType: "deleteContentBackward",
  });
  assert.equal(backspaceTwo.value, "1.000");
  assert.equal(backspaceTwo.selectionStart, 1);
  assert.equal(backspaceTwo.selectionEnd, 1);
  assert.equal(backspaceTwo.raw, "1000");

  const deleteBeforeDot = applyNumberInputEdit({
    previousValue: "1.500",
    nextValue: "1500",
    selectionStart: 1,
    selectionEnd: 1,
    inputType: "deleteContentForward",
  });
  assert.equal(deleteBeforeDot.value, "100");
  assert.equal(deleteBeforeDot.selectionStart, 1);
  assert.equal(deleteBeforeDot.selectionEnd, 1);
  assert.equal(deleteBeforeDot.raw, "100");

  const backspaceLastDigit = applyNumberInputEdit({
    previousValue: "1.500",
    nextValue: "1.50",
    selectionStart: 4,
    selectionEnd: 4,
    inputType: "deleteContentBackward",
  });
  assert.equal(backspaceLastDigit.value, "150");
  assert.equal(backspaceLastDigit.selectionStart, 3);
  assert.equal(backspaceLastDigit.selectionEnd, 3);
  assert.equal(backspaceLastDigit.raw, "150");
});

test("applyNumberInputEdit menangani koma desimal dan keadaan belum lengkap", () => {
  const commaTyped = applyNumberInputEdit({
    previousValue: "1.500",
    nextValue: "1.500,",
    selectionStart: 6,
    selectionEnd: 6,
    inputType: "insertText",
  });
  assert.equal(commaTyped.value, "1.500,");
  assert.equal(commaTyped.selectionStart, 6);
  assert.equal(commaTyped.status, "incomplete");
  assert.equal(commaTyped.raw, "1500.");
  assert.equal(commaTyped.error, null);

  const fractionTyped = applyNumberInputEdit({
    previousValue: "1.500,",
    nextValue: "1.500,5",
    selectionStart: 7,
    selectionEnd: 7,
    inputType: "insertText",
  });
  assert.equal(fractionTyped.value, "1.500,5");
  assert.equal(fractionTyped.selectionStart, 7);
  assert.equal(fractionTyped.status, "valid");
  assert.equal(fractionTyped.raw, "1500.5");
  assert.equal(fractionTyped.error, null);

  const airMineral = applyNumberInputEdit({
    previousValue: "1",
    nextValue: "1,",
    selectionStart: 2,
    selectionEnd: 2,
    inputType: "insertText",
  });
  assert.equal(airMineral.value, "1,");
  assert.equal(airMineral.status, "incomplete");
  assert.equal(airMineral.raw, "1.");

  const airMineralDone = applyNumberInputEdit({
    previousValue: "1,",
    nextValue: "1,5",
    selectionStart: 3,
    selectionEnd: 3,
    inputType: "insertText",
  });
  assert.equal(airMineralDone.value, "1,5");
  assert.equal(airMineralDone.status, "valid");
  assert.equal(airMineralDone.raw, "1.5");

  const trailingZero = applyNumberInputEdit({
    previousValue: "1,5",
    nextValue: "1,50",
    selectionStart: 4,
    selectionEnd: 4,
    inputType: "insertText",
  });
  assert.equal(trailingZero.value, "1,50");
  assert.equal(trailingZero.raw, "1.50");
  assert.equal(trailingZero.status, "valid");

  const backspaceAfterComma = applyNumberInputEdit({
    previousValue: "1.500,5",
    nextValue: "1.5005",
    selectionStart: 5,
    selectionEnd: 5,
    inputType: "deleteContentBackward",
  });
  assert.equal(backspaceAfterComma.value, "150,5");
  assert.equal(backspaceAfterComma.selectionStart, 3);
  assert.equal(backspaceAfterComma.selectionEnd, 3);
  assert.equal(backspaceAfterComma.raw, "150.5");

  const deleteBeforeComma = applyNumberInputEdit({
    previousValue: "1.500,5",
    nextValue: "1.5005",
    selectionStart: 5,
    selectionEnd: 5,
    inputType: "deleteContentForward",
  });
  assert.equal(deleteBeforeComma.value, "1.500,");
  assert.equal(deleteBeforeComma.selectionStart, 5);
  assert.equal(deleteBeforeComma.status, "incomplete");
  assert.equal(deleteBeforeComma.raw, "1500.");

  const backspaceIncompleteComma = applyNumberInputEdit({
    previousValue: "1.500,",
    nextValue: "1.500",
    selectionStart: 5,
    selectionEnd: 5,
    inputType: "deleteContentBackward",
  });
  assert.equal(backspaceIncompleteComma.value, "1.500");
  assert.equal(backspaceIncompleteComma.selectionStart, 5);
  assert.equal(backspaceIncompleteComma.selectionEnd, 5);
  assert.equal(backspaceIncompleteComma.status, "valid");
  assert.equal(backspaceIncompleteComma.raw, "1500");

  const secondComma = applyNumberInputEdit({
    previousValue: "1.500,",
    nextValue: "1.500,,",
    selectionStart: 7,
    selectionEnd: 7,
    inputType: "insertText",
  });
  assert.equal(secondComma.value, "1.500,");
  assert.equal(secondComma.selectionStart, 6);
  assert.equal(secondComma.selectionEnd, 6);
  assert.equal(secondComma.status, "incomplete");
  assert.equal(secondComma.raw, "1500.");
  assert.equal(secondComma.error, "format");
});

test("applyNumberInputEdit menormalkan nol depan dan menolak titik manual serta huruf", () => {
  const zero = applyNumberInputEdit({
    previousValue: "",
    nextValue: "0",
    selectionStart: 1,
    selectionEnd: 1,
    inputType: "insertText",
  });
  assert.equal(zero.value, "0");
  assert.equal(zero.raw, "0");
  assert.equal(zero.status, "valid");

  const leadingZero = applyNumberInputEdit({
    previousValue: "0",
    nextValue: "05",
    selectionStart: 2,
    selectionEnd: 2,
    inputType: "insertText",
  });
  assert.equal(leadingZero.value, "5");
  assert.equal(leadingZero.selectionStart, 1);
  assert.equal(leadingZero.selectionEnd, 1);
  assert.equal(leadingZero.raw, "5");

  const manualDot = applyNumberInputEdit({
    previousValue: "1.500",
    nextValue: "1.500.",
    selectionStart: 6,
    selectionEnd: 6,
    inputType: "insertText",
  });
  assert.equal(manualDot.value, "1.500");
  assert.equal(manualDot.selectionStart, 5);
  assert.equal(manualDot.selectionEnd, 5);
  assert.equal(manualDot.status, "valid");
  assert.equal(manualDot.raw, "1500");
  assert.equal(manualDot.error, "format");

  const manualDotEmpty = applyNumberInputEdit({
    previousValue: "",
    nextValue: ".",
    selectionStart: 1,
    selectionEnd: 1,
    inputType: "insertText",
  });
  assert.equal(manualDotEmpty.value, "");
  assert.equal(manualDotEmpty.selectionStart, 0);
  assert.equal(manualDotEmpty.selectionEnd, 0);
  assert.equal(manualDotEmpty.status, "empty");
  assert.equal(manualDotEmpty.raw, "");
  assert.equal(manualDotEmpty.error, "format");

  const letter = applyNumberInputEdit({
    previousValue: "1.500",
    nextValue: "1.500a",
    selectionStart: 6,
    selectionEnd: 6,
    inputType: "insertText",
  });
  assert.equal(letter.value, "1.500");
  assert.equal(letter.selectionStart, 5);
  assert.equal(letter.status, "valid");
  assert.equal(letter.raw, "1500");
  assert.equal(letter.error, "format");

  const negative = applyNumberInputEdit({
    previousValue: "",
    nextValue: "-5",
    selectionStart: 2,
    selectionEnd: 2,
    inputType: "insertText",
  });
  assert.equal(negative.value, "");
  assert.equal(negative.error, "format");
  assert.equal(negative.status, "empty");
});

test("applyNumberInputEdit menerima tempelan valid dan menolak tempelan meragukan", () => {
  const pasteRupiah = applyNumberInputEdit({
    previousValue: "",
    nextValue: "Rp 1.500.000",
    selectionStart: 12,
    selectionEnd: 12,
    inputType: "insertFromPaste",
  });
  assert.equal(pasteRupiah.value, "1.500.000");
  assert.equal(pasteRupiah.selectionStart, 9);
  assert.equal(pasteRupiah.selectionEnd, 9);
  assert.equal(pasteRupiah.status, "valid");
  assert.equal(pasteRupiah.raw, "1500000");
  assert.equal(pasteRupiah.error, null);

  const pastePlain = applyNumberInputEdit({
    previousValue: "",
    nextValue: "Rp1.500.000",
    selectionStart: 11,
    selectionEnd: 11,
    inputType: "insertFromPaste",
  });
  assert.equal(pastePlain.value, "1.500.000");
  assert.equal(pastePlain.raw, "1500000");
  assert.equal(pastePlain.error, null);

  const pasteSpaces = applyNumberInputEdit({
    previousValue: "",
    nextValue: "  1.500.000,50  ",
    selectionStart: 16,
    selectionEnd: 16,
    inputType: "insertFromPaste",
  });
  assert.equal(pasteSpaces.value, "1.500.000,50");
  assert.equal(pasteSpaces.selectionStart, 12);
  assert.equal(pasteSpaces.selectionEnd, 12);
  assert.equal(pasteSpaces.raw, "1500000.50");
  assert.equal(pasteSpaces.error, null);

  const pasteOverAll = applyNumberInputEdit({
    previousValue: "1.000",
    nextValue: "2.500.000",
    selectionStart: 9,
    selectionEnd: 9,
    inputType: "insertFromPaste",
  });
  assert.equal(pasteOverAll.value, "2.500.000");
  assert.equal(pasteOverAll.selectionStart, 9);
  assert.equal(pasteOverAll.error, null);

  const pasteSamePrefix = applyNumberInputEdit({
    previousValue: "1.500",
    nextValue: "1.500.000",
    selectionStart: 9,
    selectionEnd: 9,
    inputType: "insertFromPaste",
  });
  assert.equal(pasteSamePrefix.value, "1.500.000");
  assert.equal(pasteSamePrefix.selectionStart, 9);
  assert.equal(pasteSamePrefix.raw, "1500000");
  assert.equal(pasteSamePrefix.error, null);

  const pasteMiddle = applyNumberInputEdit({
    previousValue: "1.500",
    nextValue: "12.000.500",
    selectionStart: 6,
    selectionEnd: 6,
    inputType: "insertFromPaste",
  });
  assert.equal(pasteMiddle.value, "12.000.500");
  assert.equal(pasteMiddle.selectionStart, 6);
  assert.equal(pasteMiddle.selectionEnd, 6);
  assert.equal(pasteMiddle.raw, "12000500");
  assert.equal(pasteMiddle.error, null);

  const ambiguousPaste = applyNumberInputEdit({
    previousValue: "",
    nextValue: "1,500.00",
    selectionStart: 8,
    selectionEnd: 8,
    inputType: "insertFromPaste",
  });
  assert.equal(ambiguousPaste.value, "");
  assert.equal(ambiguousPaste.selectionStart, 0);
  assert.equal(ambiguousPaste.selectionEnd, 0);
  assert.equal(ambiguousPaste.status, "empty");
  assert.equal(ambiguousPaste.raw, "");
  assert.equal(ambiguousPaste.error, "format");

  const rejectedKeepsPrevious = applyNumberInputEdit({
    previousValue: "222",
    nextValue: "1,500.00",
    selectionStart: 8,
    selectionEnd: 8,
    inputType: "insertFromPaste",
  });
  assert.equal(rejectedKeepsPrevious.value, "222");
  assert.equal(rejectedKeepsPrevious.selectionStart, 0);
  assert.equal(rejectedKeepsPrevious.selectionEnd, 3);
  assert.equal(rejectedKeepsPrevious.status, "valid");
  assert.equal(rejectedKeepsPrevious.raw, "222");
  assert.equal(rejectedKeepsPrevious.error, "format");

  const rupiahInMiddle = applyNumberInputEdit({
    previousValue: "1.500",
    nextValue: "1Rp 2.000.500",
    selectionStart: 9,
    selectionEnd: 9,
    inputType: "insertFromPaste",
  });
  assert.equal(rupiahInMiddle.value, "1.500");
  assert.equal(rupiahInMiddle.selectionStart, 1);
  assert.equal(rupiahInMiddle.selectionEnd, 1);
  assert.equal(rupiahInMiddle.error, "format");

  const tooLarge = applyNumberInputEdit({
    previousValue: "1.000",
    nextValue: "9".repeat(400),
    selectionStart: 400,
    selectionEnd: 400,
    inputType: "insertFromPaste",
  });
  assert.equal(tooLarge.value, "1.000");
  assert.equal(tooLarge.status, "valid");
  assert.equal(tooLarge.raw, "1000");
  assert.equal(tooLarge.error, "not_finite");
});

test("applyNumberInputEdit menegakkan allowDecimal false untuk jumlah produksi", () => {
  const comma = applyNumberInputEdit({
    previousValue: "100",
    nextValue: "100,",
    selectionStart: 4,
    selectionEnd: 4,
    inputType: "insertText",
    allowDecimal: false,
  });
  assert.equal(comma.value, "100");
  assert.equal(comma.selectionStart, 3);
  assert.equal(comma.selectionEnd, 3);
  assert.equal(comma.status, "valid");
  assert.equal(comma.raw, "100");
  assert.equal(comma.error, "decimal_not_allowed");

  const pastedDecimal = applyNumberInputEdit({
    previousValue: "",
    nextValue: "1,5",
    selectionStart: 3,
    selectionEnd: 3,
    inputType: "insertFromPaste",
    allowDecimal: false,
  });
  assert.equal(pastedDecimal.value, "");
  assert.equal(pastedDecimal.status, "empty");
  assert.equal(pastedDecimal.raw, "");
  assert.equal(pastedDecimal.error, "decimal_not_allowed");

  const pastedGroupedInteger = applyNumberInputEdit({
    previousValue: "",
    nextValue: "1.500",
    selectionStart: 5,
    selectionEnd: 5,
    inputType: "insertFromPaste",
    allowDecimal: false,
  });
  assert.equal(pastedGroupedInteger.value, "1.500");
  assert.equal(pastedGroupedInteger.selectionStart, 5);
  assert.equal(pastedGroupedInteger.status, "valid");
  assert.equal(pastedGroupedInteger.raw, "1500");
  assert.equal(pastedGroupedInteger.error, null);

  const appendedDigit = applyNumberInputEdit({
    previousValue: "100",
    nextValue: "1000",
    selectionStart: 4,
    selectionEnd: 4,
    inputType: "insertText",
    allowDecimal: false,
  });
  assert.equal(appendedDigit.value, "1.000");
  assert.equal(appendedDigit.selectionStart, 5);
  assert.equal(appendedDigit.selectionEnd, 5);
  assert.equal(appendedDigit.raw, "1000");
  assert.equal(appendedDigit.error, null);
});
