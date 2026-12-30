import {baseRate, dimensionOf, UNITS} from './units';

/**
 * A record is {id, item, store, price, quantity, unit, date}: `price` dollars bought `quantity` of
 * `unit` on ISO `date`. A shelf rate such as $14.99/lb is a quantity of 1.
 */
const clean = name => name.trim().replace(/\s+/g, ' ');
const sameName = (a, b) => clean(a).toLowerCase() === clean(b).toLowerCase();
const newestFirst = (a, b) => b.date.localeCompare(a.date);

/** Weight and volume can't be compared, so the same name in each is a separate item. */
const itemKey = record => `${dimensionOf(record)}:${clean(record.item).toLowerCase()}`;

/** The newest record from each store, cheapest first. */
const currentByStore = records => {
  const stores = new Map();
  [...records].sort(newestFirst).forEach(record => {
    const key = clean(record.store).toLowerCase();
    if (!stores.has(key)) {
      stores.set(key, record);
    }
  });
  return [...stores.values()].sort((a, b) => baseRate(a) - baseRate(b));
};

/** Items with their records, most recently recorded first. */
const groupItems = records => {
  const groups = new Map();
  [...records].sort(newestFirst).forEach(record => {
    const key = itemKey(record);
    if (!groups.has(key)) {
      groups.set(key, {key, name: record.item, dimension: dimensionOf(record), records: []});
    }
    groups.get(key).records.push(record);
  });
  return [...groups.values()].map(group => ({...group, stores: currentByStore(group.records)}));
};

/** Distinct names of a field, most recently used first. */
const recentNames = (records, field) => {
  const names = [];
  [...records].sort(newestFirst).forEach(record => {
    if (!names.some(name => sameName(name, record[field]))) {
      names.push(record[field]);
    }
  });
  return names;
};

/** The spelling already in use for a name, so "costco" and "Costco" stay one store. */
const existingName = (records, field, name) =>
  recentNames(records, field).find(existing => sameName(existing, name)) || clean(name);

/**
 * How a rate compares with the cheapest current store price.
 * @returns {{kind: 'first'|'better'|'same'|'worse', percent?: number, best?: object}}
 */
const compare = (rate, records) => {
  const best = currentByStore(records)[0];
  if (!best) {
    return {kind: 'first'};
  }
  const change = (rate / baseRate(best) - 1) * 100;
  const percent = Math.round(Math.abs(change));
  if (percent === 0) {
    return {kind: 'same', percent, best};
  }
  return {kind: change < 0 ? 'better' : 'worse', percent, best};
};

const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');

const formatDate = (iso, now = new Date()) => {
  const date = new Date(iso);
  if (date.toDateString() === now.toDateString()) {
    return 'Today';
  }
  const day = `${MONTHS[date.getMonth()]} ${date.getDate()}`;
  return date.getFullYear() === now.getFullYear() ? day : `${day}, ${date.getFullYear()}`;
};

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

const BACKUP_APP = 'com.pricecomparator';

const serializeBackup = prices =>
  JSON.stringify({app: BACKUP_APP, version: 1, exportedAt: new Date().toISOString(), prices});

const isName = value => typeof value === 'string' && value.trim() !== '';
const isPositive = value => Number.isFinite(value) && value > 0;
const isRecord = r =>
  r !== null &&
  typeof r === 'object' &&
  isName(r.id) &&
  isName(r.item) &&
  isName(r.store) &&
  isPositive(r.price) &&
  isPositive(r.quantity) &&
  Object.hasOwn(UNITS, r.unit) &&
  typeof r.date === 'string' &&
  !Number.isNaN(Date.parse(r.date));

/** Prices from a backup file's text. Throws if it isn't a valid backup. */
const parseBackup = text => {
  let backup;
  try {
    backup = JSON.parse(text);
  } catch (e) {
    throw new Error("That file isn't a price backup.");
  }
  if (backup?.app !== BACKUP_APP || backup.version !== 1 || !Array.isArray(backup.prices)) {
    throw new Error("That file isn't a price backup.");
  }
  if (!backup.prices.every(isRecord)) {
    throw new Error('Some prices in that backup are damaged, so nothing was imported.');
  }
  return backup.prices;
};

/** Adds backup prices that aren't already present. Never changes or removes existing ones. */
const mergePrices = (existing, incoming) => {
  const ids = new Set(existing.map(record => record.id));
  const added = incoming.filter(record => !ids.has(record.id) && ids.add(record.id));
  return [...existing, ...added];
};

export {
  itemKey,
  sameName,
  currentByStore,
  groupItems,
  recentNames,
  existingName,
  compare,
  formatDate,
  newId,
  serializeBackup,
  parseBackup,
  mergePrices,
};
