import ART from '../data/art';
import {CATALOG, findInCatalog} from '../data/catalog';
import {UNITS} from '../utils/units';

const items = CATALOG.flatMap(section => section.items);

it('gives every item its own drawing and a valid way to price it', () => {
  expect(items.map(item => item.art).sort()).toEqual(Object.keys(ART).sort());
  expect(new Set(items.map(item => item.name)).size).toBe(items.length);
  items.forEach(item => expect(UNITS[item.unit][item.mode]).toBe(true));
});

it('finds items by name', () => {
  expect(findInCatalog(' ribeye ').art).toBe('ribeye');
  expect(findInCatalog('Dragonfruit')).toBeUndefined();
});
