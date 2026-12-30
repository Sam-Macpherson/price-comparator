import {baseRate, dimensionOf, UNITS} from './units';

/**
 * A record is {id, item, store, price, quantity, unit, date}: `price` dollars bought `quantity` of
 * `unit` on ISO `date`. A shelf rate such as $14.99/lb is a quantity of 1. `sale` is true when it was
 * a sale price, and absent otherwise. `traits` lists qualifiers such as "Cap off", if it has any,
 * and `icon` is the drawing chosen for an item that isn't in the catalog.
 */
const clean = name => name.trim().replace(/\s+/g, ' ');
/** A name without capitals, accents or punctuation, so "Zayres" and "Zayre's" are one store. */
const nameKey = name => {
  const plain = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f'\u2018\u2019`]|\.(?!\d)/g, '')
    .replace(/[-\u2013&,/]/g, ' ');
  return clean(plain) || clean(name);
};
const sameName = (a, b) => nameKey(a) === nameKey(b);
const newestFirst = (a, b) => b.date.localeCompare(a.date);

/** Weight and volume can't be compared, so the same name in each is a separate item. */
const baseKey = record => `${dimensionOf(record)}:${nameKey(record.item)}`;

/** Each set of qualifiers is priced on its own, so wagyu is never compared with regular ribeye. */
const itemKey = record => [baseKey(record), ...(record.traits || []).map(nameKey).sort()].join('|');

/** The newest price for an item at a store, for exactly these qualifiers if they're given. */
const lastAt = (records, {item, store, traits}) =>
  records
    .filter(
      r =>
        sameName(r.item, item) &&
        sameName(r.store, store) &&
        (!traits || itemKey(r) === itemKey({...r, traits})),
    )
    .sort(newestFirst)[0];

const fullName = ({item, traits = []}) => [item, ...traits].join(', ');

/**
 * What each store usually charges: its newest regular price, cheapest first. Stores only ever seen
 * on sale come last, so a passing sale is never taken for the price to beat.
 */
const currentByStore = records => {
  const stores = new Map();
  [...records]
    .sort((a, b) => Number(!!a.sale) - Number(!!b.sale) || newestFirst(a, b))
    .forEach(record => {
      const key = nameKey(record.store);
      if (!stores.has(key)) {
        stores.set(key, record);
      }
    });
  return [...stores.values()].sort(
    (a, b) => Number(!!a.sale) - Number(!!b.sale) || baseRate(a) - baseRate(b),
  );
};

/** The store's regular price around the time of a sale: the last one before it, else the next. */
const usualFor = (sale, records) => {
  const regular = records
    .filter(record => !record.sale && sameName(record.store, sale.store))
    .sort(newestFirst);
  return regular.find(record => record.date <= sale.date) || regular[regular.length - 1];
};

/** Every sale, newest first, with the percent off the store's usual price where that's known. */
const salesOf = records =>
  records
    .filter(record => record.sale)
    .sort(newestFirst)
    .map(record => {
      const usual = usualFor(record, records);
      const off = usual ? Math.round((1 - baseRate(record) / baseRate(usual)) * 100) : null;
      return {record, off: off > 0 ? off : null};
    });

const lowestSale = records =>
  records.filter(record => record.sale).sort((a, b) => baseRate(a) - baseRate(b))[0];

const DAY = 24 * 60 * 60 * 1000;

/** Average days between sales, once there are at least three on different days; otherwise null. */
const daysBetweenSales = records => {
  const days = new Set(
    records.filter(record => record.sale).map(r => new Date(r.date).setHours(0, 0, 0, 0)),
  );
  if (days.size < 3) {
    return null;
  }
  return Math.round((Math.max(...days) - Math.min(...days)) / DAY / (days.size - 1));
};

/** Items with their records, most recently recorded first. */
const groupItems = records => {
  const groups = new Map();
  [...records].sort(newestFirst).forEach(record => {
    const key = itemKey(record);
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        baseKey: baseKey(record),
        name: record.item,
        traits: record.traits || [],
        dimension: dimensionOf(record),
        records: [],
      });
    }
    groups.get(key).records.push(record);
  });
  return [...groups.values()].map(group => ({
    ...group,
    stores: currentByStore(group.records),
    sales: salesOf(group.records),
  }));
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
  (r.sale === undefined || typeof r.sale === 'boolean') &&
  (r.traits === undefined || (Array.isArray(r.traits) && r.traits.every(isName))) &&
  (r.icon === undefined || isName(r.icon)) &&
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
  clean,
  nameKey,
  baseKey,
  itemKey,
  fullName,
  lastAt,
  sameName,
  currentByStore,
  lowestSale,
  daysBetweenSales,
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
