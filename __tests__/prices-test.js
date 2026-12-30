import {baseRate, formatMoney, formatRate, parseAmount, rateIn} from '../utils/units';
import {
  compare,
  currentByStore,
  existingName,
  groupItems,
  mergePrices,
  parseBackup,
  serializeBackup,
} from '../utils/prices';

const record = (id, store, price, unit = 'lb', extra = {}) => ({
  id,
  item: 'Ribeye',
  store,
  price,
  quantity: 1,
  unit,
  date: `2026-12-0${id}T12:00:00.000Z`,
  ...extra,
});

describe('units', () => {
  it('converts a per-pound price to metric', () => {
    const rate = baseRate({price: 14.99, quantity: 1, unit: 'lb'});
    expect(formatRate(rate, 'lb')).toBe('$14.99/lb');
    expect(formatRate(rate, 'kg')).toBe('$33.05/kg');
    expect(formatRate(rate, '100g')).toBe('$3.30/100 g');
  });

  it('works out the rate from a package total', () => {
    const rate = baseRate({price: 87.4, quantity: 2.3, unit: 'kg'});
    expect(rateIn(rate, 'kg')).toBeCloseTo(38);
    expect(rateIn(rate, 'lb')).toBeCloseTo(17.2365, 3);
  });

  it('handles volume and count', () => {
    expect(formatRate(baseRate({price: 6, quantity: 4, unit: 'l'}), '100ml')).toBe('$0.15/100 mL');
    const eggs = baseRate({price: 9, quantity: 30, unit: 'each'});
    expect(formatRate(eggs, 'dozen')).toBe('$3.60/dozen');
    expect(formatRate(eggs, 'each')).toBe('$0.30 each');
  });

  it('formats money', () => {
    expect(formatMoney(1234567.5)).toBe('$1,234,567.50');
    expect(formatMoney(0.0345)).toBe('$0.0345');
  });

  it('parses typed amounts', () => {
    expect(parseAmount('14.99')).toBe(14.99);
    expect(parseAmount('14,99')).toBe(14.99);
    expect(parseAmount('.5')).toBe(0.5);
    ['', '0', '-1', '1.2.3', 'abc', '.'].forEach(t => expect(parseAmount(t)).toBeNull());
  });
});

describe('prices', () => {
  const prices = [
    record(1, 'Costco', 12),
    record(2, 'Safeway', 20),
    record(3, 'costco', 16),
    record(4, 'Business Center', 30, 'kg'),
  ];

  it('ranks the newest price per store across units', () => {
    expect(currentByStore(prices).map(p => p.id)).toEqual([4, 3, 2]);
  });

  it('compares with the cheapest current price', () => {
    const at = price => compare(baseRate({price, quantity: 1, unit: 'kg'}), prices);
    expect(at(27)).toMatchObject({kind: 'better', percent: 10});
    expect(at(30)).toMatchObject({kind: 'same'});
    expect(at(33)).toMatchObject({kind: 'worse', percent: 10, best: {id: 4}});
    expect(compare(1, [])).toEqual({kind: 'first'});
  });

  it('keeps weight and count of the same item apart', () => {
    const groups = groupItems([...prices, record(5, 'Costco', 25, 'each', {item: 'ribeye '})]);
    expect(groups.map(g => [g.dimension, g.records.length])).toEqual([
      ['count', 1],
      ['weight', 4],
    ]);
  });

  it('reuses existing spelling', () => {
    expect(existingName(prices, 'item', ' ribeye ')).toBe('Ribeye');
    expect(existingName(prices, 'store', 'No  Frills')).toBe('No Frills');
  });

  it('round-trips backups without duplicating', () => {
    const saved = prices.map(p => ({...p, id: `p${p.id}`}));
    const restored = parseBackup(serializeBackup(saved));
    expect(mergePrices([], restored)).toEqual(saved);
    expect(mergePrices(saved, restored)).toEqual(saved);
  });

  it('rejects files that are not valid backups', () => {
    expect(() => parseBackup('nope')).toThrow();
    expect(() => parseBackup('null')).toThrow();
    expect(() => parseBackup(serializeBackup([{id: 'x'}]))).toThrow(/damaged/);
  });
});
