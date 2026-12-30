import LIBRARY from '../data/library';
import {chosenIcons, drawingOf, iconFor, moreItems, suggestIcons} from '../utils/icons';
import {parseBackup, serializeBackup} from '../utils/prices';

const icons = LIBRARY.flatMap(section => section.icons);
const first = name => suggestIcons(name)[0]?.key;

it('has a unique name and a drawing for every icon', () => {
  expect(new Set(icons.map(icon => icon.key)).size).toBe(icons.length);
  expect(new Set(icons.map(icon => icon.name)).size).toBe(icons.length);
  icons.forEach(icon => expect(drawingOf(icon.key)).toMatch(/^M[\d\s.,MLCHVASQTZlchvasqtz-]+$/));
});

it('suggests icons that suit a name', () => {
  expect(first('Peach')).toBe('peaches');
  expect(suggestIcons('Halibut').map(icon => icon.key)).toEqual(
    expect.arrayContaining(['fish', 'fishFillet', 'fishSteak', 'flatfish']),
  );
  expect(first('Goat cheese')).toBe('brie');
  expect(first('Ketchup')).toBe('bottle');
  expect(first('Dill pickles')).toBe('jar');
  expect(first('Cherry tomatoes')).toBe('cherryTomatoes');
  expect(suggestIcons('Zzyzx')).toEqual([]);
});

it('finds library items by name, except those already in the menu', () => {
  expect(moreItems('peach', [])).toEqual(['Peaches']);
  expect(moreItems('peach', ['peaches'])).toEqual([]);
  expect(moreItems('ribeye', [])).toEqual([]);
  expect(moreItems('', [])).toEqual([]);
});

it('remembers a chosen icon, including in backups', () => {
  const record = {
    id: '1',
    item: 'Halibut',
    store: 'Costco',
    price: 20,
    quantity: 1,
    unit: 'lb',
    date: '2026-12-01T12:00:00.000Z',
    icon: 'flatfish',
  };
  const chosen = chosenIcons([record, {...record, id: '2', date: '2026-12-02', icon: undefined}]);
  expect(iconFor('halibut', [], chosen.get('halibut'))).toBe('flatfish');
  expect(iconFor('Peaches')).toBe('peaches');
  expect(iconFor('Ribeye', ['Cap off'], 'flatfish')).toBe('ribeyeCapOff');
  expect(iconFor('Halibut', [], 'gone')).toBeUndefined();
  expect(parseBackup(serializeBackup([record]))).toEqual([record]);
});
