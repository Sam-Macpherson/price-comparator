/**
 * `base` is how many grams, millilitres or items one of the unit is. Units with `rate` can be shown
 * as "$ per unit"; units with `size` can describe how much is in a package.
 */
const UNITS = {
  lb: {dimension: 'weight', base: 453.59237, label: 'lb', rate: true, size: true},
  kg: {dimension: 'weight', base: 1000, label: 'kg', rate: true, size: true},
  '100g': {dimension: 'weight', base: 100, label: '100 g', rate: true},
  g: {dimension: 'weight', base: 1, label: 'g', size: true},
  oz: {dimension: 'weight', base: 28.349523125, label: 'oz', rate: true, size: true},
  l: {dimension: 'volume', base: 1000, label: 'L', rate: true, size: true},
  '100ml': {dimension: 'volume', base: 100, label: '100 mL', rate: true},
  ml: {dimension: 'volume', base: 1, label: 'mL', size: true},
  floz: {dimension: 'volume', base: 29.5735295625, label: 'US fl oz', rate: true, size: true},
  gal: {dimension: 'volume', base: 3785.411784, label: 'US gal', rate: true, size: true},
  each: {dimension: 'count', base: 1, label: 'each', sizeLabel: 'items', rate: true, size: true},
  dozen: {dimension: 'count', base: 12, label: 'dozen', rate: true, size: true},
  '100ct': {dimension: 'count', base: 100, label: '100 items', rate: true},
};

const DIMENSIONS = [
  {value: 'weight', label: 'Weight'},
  {value: 'volume', label: 'Volume'},
  {value: 'count', label: 'Count'},
];

const unitsFor = (dimension, kind) =>
  Object.keys(UNITS).filter(id => UNITS[id].dimension === dimension && UNITS[id][kind]);

const dimensionOf = record => UNITS[record.unit].dimension;

/** Dollars per gram, millilitre or item. */
const baseRate = ({price, quantity, unit}) => price / (quantity * UNITS[unit].base);

const rateIn = (rate, unit) => rate * UNITS[unit].base;

/** Small rates such as $0.034 per 100 mL would all look alike with two decimals. */
const formatMoney = amount => {
  const decimals = amount > 0 && amount < 0.1 ? 4 : 2;
  const [whole, fraction] = amount.toFixed(decimals).split('.');
  return `$${whole.replace(/\B(?=(\d{3})+$)/g, ',')}.${fraction}`;
};

const formatRate = (rate, unit) =>
  unit === 'each'
    ? `${formatMoney(rateIn(rate, unit))} each`
    : `${formatMoney(rateIn(rate, unit))}/${UNITS[unit].label}`;

/** Positive number from typed text, accepting a decimal comma; null if it isn't one. */
const parseAmount = text => {
  const cleaned = text.trim().replace(',', '.');
  if (!/^(\d+\.?\d*|\.\d+)$/.test(cleaned)) {
    return null;
  }
  const value = Number(cleaned);
  return Number.isFinite(value) && value > 0 ? value : null;
};

export {
  UNITS,
  DIMENSIONS,
  unitsFor,
  dimensionOf,
  baseRate,
  rateIn,
  formatMoney,
  formatRate,
  parseAmount,
};
