const RAW_NUMBER_PATTERN = /^\d+(?:\.\d*)?$/;
const GROUPED_INTEGER_PATTERN = /^\d{1,3}(?:\.\d{3})+$/;

function expandExponential(text) {
  const [mantissa, exponentText] = text.toLowerCase().split("e");
  const exponent = Number(exponentText);
  const [integerPart, fractionPart = ""] = mantissa.split(".");
  const digits = `${integerPart}${fractionPart}`;
  const pointIndex = integerPart.length + exponent;
  if (pointIndex <= 0) {
    return `0.${"0".repeat(-pointIndex)}${digits}`;
  }
  if (pointIndex >= digits.length) {
    return `${digits}${"0".repeat(pointIndex - digits.length)}`;
  }
  return `${digits.slice(0, pointIndex)}.${digits.slice(pointIndex)}`;
}

function toRawString(value) {
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value < 0) {
      return null;
    }
    if (value === 0) {
      return "0";
    }
    const text = String(value);
    if (/e/i.test(text)) {
      const expanded = expandExponential(text);
      return RAW_NUMBER_PATTERN.test(expanded) ? expanded : null;
    }
    return /^\d+(?:\.\d+)?$/.test(text) ? text : null;
  }
  if (typeof value === "string") {
    return RAW_NUMBER_PATTERN.test(value) ? value : null;
  }
  return null;
}

export function formatNumberDisplay(value) {
  const raw = toRawString(value);
  if (raw === null) {
    return "";
  }
  const dotIndex = raw.indexOf(".");
  const hasDecimalPoint = dotIndex !== -1;
  const integerRaw = hasDecimalPoint ? raw.slice(0, dotIndex) : raw;
  const fraction = hasDecimalPoint ? raw.slice(dotIndex + 1) : "";
  const integer = integerRaw.replace(/^0+(?=\d)/, "");
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return hasDecimalPoint ? `${grouped},${fraction}` : grouped;
}

function parseResult(status, { value = null, raw = null, code = null } = {}) {
  return { status, value, raw, code };
}

function invalidResult(code) {
  return parseResult("invalid", { code });
}

export function parseNumberInput(text, { allowDecimal = true } = {}) {
  if (text === null || text === undefined) {
    return parseResult("empty", { raw: "" });
  }
  let core = String(text).trim();
  if (core === "") {
    return parseResult("empty", { raw: "" });
  }
  if (/^rp/i.test(core)) {
    core = core.replace(/^rp\s*/i, "");
    if (core === "") {
      return invalidResult("format");
    }
  }
  if (core.includes(",") && !allowDecimal) {
    return invalidResult("decimal_not_allowed");
  }

  const commaIndex = core.indexOf(",");
  let integerPart = core;
  let fractionPart = null;
  if (commaIndex !== -1) {
    if (core.indexOf(",", commaIndex + 1) !== -1) {
      return invalidResult("format");
    }
    integerPart = core.slice(0, commaIndex);
    fractionPart = core.slice(commaIndex + 1);
    if (!/^\d*$/.test(fractionPart)) {
      return invalidResult("format");
    }
  }

  const plainInteger = /^\d+$/.test(integerPart);
  const groupedInteger = GROUPED_INTEGER_PATTERN.test(integerPart);
  if (!plainInteger && !groupedInteger) {
    return invalidResult("format");
  }

  const digits = integerPart.replace(/\./g, "").replace(/^0+(?=\d)/, "");
  if (fractionPart === null) {
    const value = Number(digits);
    if (!Number.isFinite(value)) {
      return invalidResult("not_finite");
    }
    return parseResult("valid", { value, raw: digits });
  }
  if (fractionPart === "") {
    if (!Number.isFinite(Number(digits))) {
      return invalidResult("not_finite");
    }
    return parseResult("incomplete", { raw: `${digits}.` });
  }
  const raw = `${digits}.${fractionPart}`;
  const value = Number(raw);
  if (!Number.isFinite(value)) {
    return invalidResult("not_finite");
  }
  return parseResult("valid", { value, raw });
}

function semanticFromParsed(parsed, fallbackText) {
  if (parsed.status === "valid" || parsed.status === "incomplete") {
    return parsed.raw.replace(".", ",");
  }
  if (parsed.status === "empty") {
    return "";
  }
  return fallbackText.replace(/\./g, "");
}

function countSemanticChars(text, endIndex) {
  let count = 0;
  const limit = Math.min(endIndex, text.length);
  for (let index = 0; index < limit; index += 1) {
    if (text[index] !== ".") {
      count += 1;
    }
  }
  return count;
}

function normalizeSemantic(semantic, allowDecimal) {
  if (semantic === "") {
    return {
      ok: true,
      status: "empty",
      raw: "",
      display: "",
      semantic: "",
      leadingZerosRemoved: 0,
    };
  }
  if (semantic.includes(",") && !allowDecimal) {
    return { ok: false, code: "decimal_not_allowed" };
  }
  const commaIndex = semantic.indexOf(",");
  let integerPart = semantic;
  let fractionPart = null;
  if (commaIndex !== -1) {
    if (semantic.indexOf(",", commaIndex + 1) !== -1) {
      return { ok: false, code: "format" };
    }
    integerPart = semantic.slice(0, commaIndex);
    fractionPart = semantic.slice(commaIndex + 1);
  }
  if (!/^\d+$/.test(integerPart)) {
    return { ok: false, code: "format" };
  }
  if (fractionPart !== null && !/^\d*$/.test(fractionPart)) {
    return { ok: false, code: "format" };
  }
  const normalizedInteger = integerPart.replace(/^0+(?=\d)/, "");
  const leadingZerosRemoved = integerPart.length - normalizedInteger.length;
  let raw;
  let status;
  if (fractionPart === null) {
    raw = normalizedInteger;
    status = "valid";
  } else if (fractionPart === "") {
    raw = `${normalizedInteger}.`;
    status = "incomplete";
  } else {
    raw = `${normalizedInteger}.${fractionPart}`;
    status = "valid";
  }
  if (!Number.isFinite(Number(normalizedInteger))) {
    return { ok: false, code: "not_finite" };
  }
  if (status === "valid" && !Number.isFinite(Number(raw))) {
    return { ok: false, code: "not_finite" };
  }
  const semanticNormalized = raw.replace(".", ",");
  return {
    ok: true,
    status,
    raw,
    display: formatNumberDisplay(raw),
    semantic: semanticNormalized,
    leadingZerosRemoved,
  };
}

function displayCaretPosition(display, semanticIndex) {
  if (semanticIndex <= 0) {
    return 0;
  }
  let seen = 0;
  for (let index = 0; index < display.length; index += 1) {
    if (display[index] !== ".") {
      seen += 1;
      if (seen === semanticIndex) {
        return index + 1;
      }
    }
  }
  return display.length;
}

function clampIndex(value, max) {
  const number = Number.isInteger(value) ? value : 0;
  return Math.max(0, Math.min(number, max));
}

export function applyNumberInputEdit({
  previousValue = "",
  nextValue = "",
  selectionStart = 0,
  selectionEnd = selectionStart,
  inputType = "",
  allowDecimal = true,
} = {}) {
  const previous = String(previousValue ?? "");
  const next = String(nextValue ?? "");
  const previousParsed = parseNumberInput(previous, { allowDecimal });
  const previousSemantic = semanticFromParsed(previousParsed, previous);

  const reject = (code, start, end) => ({
    value: previous,
    selectionStart: clampIndex(start, previous.length),
    selectionEnd: clampIndex(end, previous.length),
    status: previousParsed.status,
    raw: previousParsed.raw,
    error: code,
  });

  const finish = (semantic, caretSemantic, start, end) => {
    const normalized = normalizeSemantic(semantic, allowDecimal);
    if (!normalized.ok) {
      return reject(normalized.code, start, end);
    }
    let caret = caretSemantic;
    if (caret > normalized.leadingZerosRemoved) {
      caret -= normalized.leadingZerosRemoved;
    } else {
      caret = 0;
    }
    caret = Math.max(0, Math.min(caret, normalized.semantic.length));
    const position = displayCaretPosition(normalized.display, caret);
    return {
      value: normalized.display,
      selectionStart: position,
      selectionEnd: position,
      status: normalized.status,
      raw: normalized.raw,
      error: null,
    };
  };

  if (previous === next) {
    const start = clampIndex(selectionStart, previous.length);
    const end = clampIndex(selectionEnd, previous.length);
    return {
      value: previous,
      selectionStart: start,
      selectionEnd: end,
      status: previousParsed.status,
      raw: previousParsed.raw,
      error: null,
    };
  }

  const caretAtEnd = clampIndex(selectionStart, next.length) === next.length
    && clampIndex(selectionEnd, next.length) === next.length;
  if (caretAtEnd) {
    const wholeParsed = parseNumberInput(next, { allowDecimal });
    if (wholeParsed.status === "valid" || wholeParsed.status === "incomplete") {
      const wholeSemantic = wholeParsed.raw.replace(".", ",");
      const whole = normalizeSemantic(wholeSemantic, allowDecimal);
      if (whole.ok) {
        const position = displayCaretPosition(whole.display, whole.semantic.length);
        return {
          value: whole.display,
          selectionStart: position,
          selectionEnd: position,
          status: whole.status,
          raw: whole.raw,
          error: null,
        };
      }
    }
  }

  let prefix = 0;
  const shorterLength = Math.min(previous.length, next.length);
  while (prefix < shorterLength && previous[prefix] === next[prefix]) {
    prefix += 1;
  }
  let suffix = 0;
  while (
    suffix < shorterLength - prefix
    && previous[previous.length - 1 - suffix] === next[next.length - 1 - suffix]
  ) {
    suffix += 1;
  }
  const removedStart = prefix;
  const removedEnd = previous.length - suffix;
  const removed = previous.slice(removedStart, removedEnd);
  const inserted = next.slice(prefix, next.length - suffix);
  const semanticStart = countSemanticChars(previous, removedStart);
  const removedSemanticCount = countSemanticChars(removed, removed.length);
  const base = previousSemantic.slice(0, semanticStart)
    + previousSemantic.slice(semanticStart + removedSemanticCount);

  if (inserted === "") {
    if (removed === "") {
      return finish(previousSemantic, semanticStart, removedStart, removedEnd);
    }
    if (removedSemanticCount === 0) {
      const deletingForward = inputType === "deleteContentForward";
      if (deletingForward) {
        if (semanticStart >= previousSemantic.length) {
          return reject("format", removedStart, removedEnd);
        }
        const semantic = previousSemantic.slice(0, semanticStart)
          + previousSemantic.slice(semanticStart + 1);
        return finish(semantic, semanticStart, removedStart, removedEnd);
      }
      if (semanticStart === 0) {
        return reject("format", removedStart, removedEnd);
      }
      const semantic = previousSemantic.slice(0, semanticStart - 1)
        + previousSemantic.slice(semanticStart);
      return finish(semantic, semanticStart - 1, removedStart, removedEnd);
    }
    if (previousSemantic[semanticStart] === "," && removedSemanticCount === 1) {
      const integerPart = previousSemantic.slice(0, semanticStart);
      const fractionPart = previousSemantic.slice(semanticStart + 1);
      if (fractionPart.length > 0) {
        if (inputType === "deleteContentForward") {
          const newFraction = fractionPart.slice(1);
          return finish(
            `${integerPart},${newFraction}`,
            semanticStart,
            removedStart,
            removedEnd,
          );
        }
        if (integerPart.length === 0) {
          return reject("format", removedStart, removedEnd);
        }
        const newInteger = integerPart.length > 1 ? integerPart.slice(0, -1) : "0";
        const caret = integerPart.length > 1 ? semanticStart - 1 : 0;
        return finish(
          `${newInteger},${fractionPart}`,
          caret,
          removedStart,
          removedEnd,
        );
      }
      return finish(integerPart, integerPart.length, removedStart, removedEnd);
    }
    return finish(base, semanticStart, removedStart, removedEnd);
  }

  if (/^\d+$/.test(inserted)) {
    const semantic = base.slice(0, semanticStart) + inserted + base.slice(semanticStart);
    return finish(
      semantic,
      semanticStart + inserted.length,
      removedStart,
      removedEnd,
    );
  }

  if (inserted === ",") {
    if (!allowDecimal) {
      return reject("decimal_not_allowed", removedStart, removedEnd);
    }
    if (base.includes(",")) {
      return reject("format", removedStart, removedEnd);
    }
    if (semanticStart === 0) {
      return reject("format", removedStart, removedEnd);
    }
    const semantic = `${base.slice(0, semanticStart)},${base.slice(semanticStart)}`;
    return finish(semantic, semanticStart + 1, removedStart, removedEnd);
  }

  const insertedParsed = parseNumberInput(inserted, { allowDecimal });
  if (insertedParsed.status !== "valid" && insertedParsed.status !== "incomplete") {
    const code = insertedParsed.status === "invalid"
      ? insertedParsed.code
      : "format";
    return reject(code, removedStart, removedEnd);
  }
  const wholeReplacement = removedStart === 0 && removedEnd === previous.length;
  const hasCurrencyPrefix = /^\s*rp/i.test(inserted);
  if ((hasCurrencyPrefix || insertedParsed.status === "incomplete") && !wholeReplacement) {
    return reject("format", removedStart, removedEnd);
  }
  const insertedSemantic = insertedParsed.raw.replace(".", ",");
  if (wholeReplacement) {
    return finish(insertedSemantic, insertedSemantic.length, removedStart, removedEnd);
  }
  const semantic = base.slice(0, semanticStart)
    + insertedSemantic
    + base.slice(semanticStart);
  return finish(
    semantic,
    semanticStart + insertedSemantic.length,
    removedStart,
    removedEnd,
  );
}
