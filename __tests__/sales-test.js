import {
  compare,
  currentByStore,
  daysBetweenSales,
  groupItems,
  lowestSale,
  parseBackup,
  serializeBackup,
} from '../utils/prices';
import {changeAt, priceStats, storeSeries} from '../utils/history';

const record = (id, store, price, date, sale) => ({
  id,
  item: 'Ribeye',
  store,
  price,
  quantity: 1,
  unit: 'each',
  date: `${date}T12:00:00.000Z`,
  ...(sale && {sale}),
});

const records = [
  record('a', 'Costco', 20, '2026-08-01'),
  record('b', 'Costco', 14, '2026-09-01', true),
  record('c', 'Costco', 22, '2026-10-01'),
  record('d', 'Safeway', 10, '2026-10-05', true),
  record('e', 'Costco', 11, '2026-11-01', true),
];

it('uses regular prices as what a store charges', () => {
  expect(currentByStore(records).map(r => r.id)).toEqual(['c', 'd']);
  expect(compare(11, records)).toMatchObject({kind: 'better', percent: 50, best: {id: 'c'}});
});

it('falls back to a sale when nothing else is known', () => {
  expect(compare(20, [records[3]])).toMatchObject({kind: 'worse', best: {id: 'd'}});
});

it('measures sales against the usual price at the time', () => {
  const [group] = groupItems(records);
  expect(group.sales.map(s => [s.record.id, s.off])).toEqual([
    ['e', 50],
    ['d', null],
    ['b', 30],
  ]);
  expect(lowestSale(records).id).toBe('d');
});

it('estimates how often sales come round', () => {
  expect(daysBetweenSales(records)).toBe(31);
  expect(daysBetweenSales(records.slice(0, 4))).toBeNull();
});

it('keeps sales out of averages and price changes', () => {
  expect(priceStats(records)).toMatchObject({average: 21, averageCount: 2, lowest: {id: 'd'}});
  const [costco] = storeSeries(records);
  expect(changeAt(costco, 'c')).toBe(10);
  expect(changeAt(costco, 'e')).toBeNull();
});

it('backs up the sale mark', () => {
  expect(parseBackup(serializeBackup(records))).toEqual(records);
  expect(() => parseBackup(serializeBackup([{...records[0], sale: 'yes'}]))).toThrow(/damaged/);
});
