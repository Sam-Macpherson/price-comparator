import ART from '../data/art';
import {CATALOG, artFor, findInCatalog, matchItem, quickPicks, toggleTrait} from '../data/catalog';
import {drawingOf} from '../utils/icons';
import {UNITS} from '../utils/units';

const items = CATALOG.flatMap(section => section.items);

it('gives every item a drawing and a valid way to price it', () => {
  const used = items.flatMap(item => [item.art, ...Object.values(item.traitArt)]);
  used.forEach(key => expect(drawingOf(key)).toMatch(/^M/));
  expect(used).toEqual(expect.arrayContaining(Object.keys(ART)));
  expect(new Set(items.map(item => item.name)).size).toBe(items.length);
  items.forEach(item => {
    expect(UNITS[item.unit][item.mode]).toBe(true);
    const traits = item.traits.flat();
    expect(new Set(traits).size).toBe(traits.length);
    Object.keys(item.traitArt).forEach(trait => expect(traits).toContain(trait));
  });
});

it('finds items by name', () => {
  expect(findInCatalog(' ribeye ').art).toBe('ribeye');
  expect(findInCatalog('Dragonfruit')).toBeUndefined();
});

it('offers recent items first, then common ones', () => {
  const common = quickPicks([]);
  expect(common).toHaveLength(8);
  common.forEach(name => expect(findInCatalog(name)).toBeDefined());
  const record = {store: 'Costco', price: 1, quantity: 1, unit: 'lb'};
  const picks = quickPicks([
    {...record, id: '1', item: 'Mangoes', date: '2026-12-01T12:00:00.000Z'},
    {...record, id: '2', item: 'eggs', date: '2026-12-02T12:00:00.000Z'},
  ]);
  expect(picks.slice(0, 3)).toEqual(['eggs', 'Mangoes', 'Ribeye']);
  expect(picks).toHaveLength(8);
  expect(picks).not.toContain('Eggs');
});

it('allows one qualifier from each group, plus any of your own', () => {
  const pick = (...traits) => traits.reduce((all, t) => toggleTrait('Ribeye', all, t), []);
  expect(pick('Cap on', 'Wagyu', 'cap off')).toEqual(['Wagyu', 'Cap off']);
  expect(pick('Cap on', 'Cap on')).toEqual([]);
  expect(pick('Cap on', 'Grass-fed', 'Dry-aged')).toEqual(['Cap on', 'Grass-fed', 'Dry-aged']);
  expect(artFor('Ribeye', ['Wagyu', 'Cap off'])).toBe('ribeyeCapOff');
  expect(artFor('Ribeye', ['Wagyu'])).toBe('ribeye');
});

it('understands qualifiers in a search', () => {
  expect(matchItem('Onions', 'red onions')).toEqual({traits: ['Red'], exact: true});
  expect(matchItem('Ground beef', 'extra lean ground beef').traits).toEqual(['Extra lean']);
  expect(matchItem('Rice', 'basm')).toEqual({traits: [], exact: false});
  expect(matchItem('Milk', 'red onions')).toBeNull();
  expect(matchItem('Milk', '')).toEqual({traits: [], exact: true});
});

it('finds kinds of peppers, flour and deli meat by searching for them', () => {
  expect(matchItem('Bell peppers', 'red bell peppers')).toEqual({traits: ['Red'], exact: true});
  expect(matchItem('Flour', 'bread flour')).toEqual({traits: ['Bread'], exact: true});
  expect(matchItem('Deli slices', 'turkey').traits).toEqual(['Turkey']);
});
