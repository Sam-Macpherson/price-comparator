import {sameName} from './prices';
import {baseRate} from './units';

const time = record => Date.parse(record.date);
const oldestFirst = (a, b) => time(a) - time(b);

/**
 * One line per store, in the order stores were first recorded, so a store keeps its color as more
 * are added. Points run oldest to newest.
 */
const storeSeries = records => {
  const series = [];
  [...records].sort(oldestFirst).forEach(record => {
    let line = series.find(s => sameName(s.store, record.store));
    if (!line) {
      line = {store: record.store, points: []};
      series.push(line);
    }
    line.points.push({id: record.id, time: time(record), rate: baseRate(record), record});
  });
  return series;
};

/** The average leaves sales out, so it reflects what the item normally costs. */
const priceStats = records => {
  const sorted = [...records].sort((a, b) => baseRate(a) - baseRate(b));
  const regular = records.filter(record => !record.sale);
  const counted = regular.length > 0 ? regular : records;
  const total = counted.reduce((sum, record) => sum + baseRate(record), 0);
  return {
    lowest: sorted[0],
    highest: sorted[sorted.length - 1],
    average: total / counted.length,
    averageCount: counted.length,
  };
};

/** Whole-percent change from a store's previous regular price; null for its first, or a sale. */
const changeAt = (line, id) => {
  const points = line.points.filter(point => !point.record.sale);
  const index = points.findIndex(point => point.id === id);
  if (index < 1) {
    return null;
  }
  return Math.round((points[index].rate / points[index - 1].rate - 1) * 100);
};

/** Round-numbered axis covering the values. Doesn't start at zero, so small moves stay visible. */
const niceTicks = (min, max, target = 4) => {
  const spread = max - min || max * 0.2;
  const low = min - spread * 0.1;
  const high = max + spread * 0.1;
  const rough = (high - low) / target;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].find(n => n * magnitude >= rough * 0.999) * magnitude;
  const first = Math.max(0, Math.floor(low / step));
  const last = Math.ceil(high / step);
  return Array.from({length: last - first + 1}, (_, i) => (first + i) * step);
};

export {storeSeries, priceStats, changeAt, niceTicks};
