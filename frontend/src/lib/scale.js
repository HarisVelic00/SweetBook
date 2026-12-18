// Scaling ingredient amounts when the number of servings changes.
// Quantities are free text ("200 g", "1 1/2 cups", "a pinch"), so the leading
// number is parsed and the rest of the text is kept as it is.

const UNICODE_FRACTIONS = {
  "½": 0.5,
  "¼": 0.25,
  "¾": 0.75,
  "⅓": 1 / 3,
  "⅔": 2 / 3,
  "⅛": 0.125,
};

const NICE_FRACTIONS = [
  [0, ""],
  [1 / 8, "1/8"],
  [1 / 4, "1/4"],
  [1 / 3, "1/3"],
  [3 / 8, "3/8"],
  [1 / 2, "1/2"],
  [5 / 8, "5/8"],
  [2 / 3, "2/3"],
  [3 / 4, "3/4"],
  [7 / 8, "7/8"],
  [1, ""],
];

// Matches "1 1/2", "1/2", "2.5", "2,5", "½", "1½" at the start of the text.
const NUMBER = String.raw`(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?[½¼¾⅓⅔⅛]?|[½¼¾⅓⅔⅛])`;
const LEADING = new RegExp(`^\\s*${NUMBER}(?:\\s*-\\s*${NUMBER})?`);

function toNumber(text) {
  const mixed = text.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);

  const fraction = text.match(/^(\d+)\/(\d+)$/);
  if (fraction) return Number(fraction[1]) / Number(fraction[2]);

  const withSymbol = text.match(/^(\d+(?:[.,]\d+)?)?([½¼¾⅓⅔⅛])$/);
  if (withSymbol) {
    return (
      Number(withSymbol[1]?.replace(",", ".") ?? 0) +
      UNICODE_FRACTIONS[withSymbol[2]]
    );
  }

  return Number(text.replace(",", "."));
}

export function formatAmount(value) {
  if (value >= 10) return String(Math.round(value));

  const whole = Math.floor(value);
  const rest = value - whole;

  const [nearest, label] = NICE_FRACTIONS.reduce((best, option) =>
    Math.abs(option[0] - rest) < Math.abs(best[0] - rest) ? option : best,
  );

  if (Math.abs(nearest - rest) <= 0.02) {
    if (nearest === 1) return String(whole + 1);
    if (label === "") return String(whole);
    return whole > 0 ? `${whole} ${label}` : label;
  }

  return String(Number(value.toFixed(1)));
}

export function scaleQuantity(quantity, factor) {
  if (!quantity || factor === 1) return quantity ?? "";

  const match = quantity.match(LEADING);
  if (!match) return quantity;

  const from = formatAmount(toNumber(match[1]) * factor);
  const to = match[2] ? `-${formatAmount(toNumber(match[2]) * factor)}` : "";

  return `${from}${to}${quantity.slice(match[0].length)}`;
}
