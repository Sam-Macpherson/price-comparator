import {changeAt, niceTicks, priceStats, storeSeries} from '../utils/history';

const record = (id, store, price, date) => ({
  id,
  item: 'Ribeye',
  store,
  price,
  quantity: 1,
  unit: '100g',
  date: `${date}T12:00:00.000Z`,
});

const records = [
  record('c', 'costco', 330, '2026-11-01'),
  record('b', 'Safeway', 450, '2026-10-15'),
  record('a', 'Costco', 300, '2026-10-01'),
];

it('builds a line per store in first-recorded order', () => {
  const series = storeSeries(records);
  expect(series.map(s => [s.store, s.points.map(p => p.id)])).toEqual([
    ['Costco', ['a', 'c']],
    ['Safeway', ['b']],
  ]);
  expect(changeAt(series[0], 'c')).toBe(10);
  expect(changeAt(series[0], 'a')).toBeNull();
});

it('summarizes prices', () => {
  const stats = priceStats(records);
  expect([stats.lowest.id, stats.highest.id]).toEqual(['a', 'b']);
  expect(stats.average).toBeCloseTo(3.6);
});

it('picks axis ticks that cover the data', () => {
  [
    [12, 20],
    [5, 5],
    [0.0301, 0.0349],
    [0.2, 900],
  ].forEach(([min, max]) => {
    const ticks = niceTicks(min, max);
    expect(ticks[0]).toBeGreaterThanOrEqual(0);
    expect(ticks[0]).toBeLessThanOrEqual(min);
    expect(ticks[ticks.length - 1]).toBeGreaterThanOrEqual(max);
    expect(ticks.length).toBeGreaterThan(2);
    expect(ticks.length).toBeLessThan(9);
  });
});
