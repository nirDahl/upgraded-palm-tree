// Turns "$1,234.50" into 1234.5 so amounts on the page can be compared as numbers.
function parseMoney(text) {
  const value = Number(String(text).replace(/[^0-9.-]/g, ''));
  if (Number.isNaN(value)) throw new Error(`Not an amount: "${text}"`);
  return value;
}

// Rounds to cents, so 0.1 + 0.2 compares equal to 0.3.
const cents = (value) => Math.round(value * 100) / 100;

module.exports = { parseMoney, cents };
