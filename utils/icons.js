import {createContext} from 'react';
import ART from '../data/art';
import {artFor, findInCatalog} from '../data/catalog';
import LIBRARY from '../data/library';
import {nameKey, sameName} from './prices';

const ICONS = LIBRARY.flatMap(section => section.icons);
const PATHS = new Map(ICONS.map(icon => [icon.key, icon.path || ART[icon.key]]));
// Bags and boxes are only shapes to choose; nobody is looking for an item called "Box".
const NAMED = LIBRARY.filter(section => section.title !== 'Generic').flatMap(s => s.icons);

const drawingOf = key => PATHS.get(key);

/** Icons chosen for items, as a Map from item name key to icon key. */
const IconContext = createContext(new Map());

/** The newest record with an icon decides, so an item looks the same everywhere. */
const chosenIcons = prices => {
  const icons = new Map();
  [...prices]
    .sort((a, b) => a.date.localeCompare(b.date))
    .filter(record => record.icon)
    .forEach(record => icons.set(nameKey(record.item), record.icon));
  return icons;
};

const iconNamed = name => NAMED.find(icon => sameName(icon.name, name));

/** Catalog items keep their own drawings; others use the chosen icon, or one of the same name. */
const iconFor = (name, traits, chosen) =>
  artFor(name, traits) || (drawingOf(chosen) ? chosen : iconNamed(name)?.key);

/** Library items a search could mean, leaving out what's already in the menu. */
const moreItems = (query, names) => {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return words.length === 0
    ? []
    : NAMED.map(icon => icon.name).filter(
        name =>
          words.every(word => name.toLowerCase().includes(word)) &&
          !findInCatalog(name) &&
          !names.some(used => sameName(used, name)),
      );
};

const singular = word =>
  word.length > 3
    ? word
        .replace(/ies$/, 'y')
        .replace(/(oes|ches|shes|sses)$/, m => m.slice(0, -2))
        .replace(/([^s])s$/, '$1')
    : word;
const wordsOf = text => nameKey(text).split(' ').filter(Boolean).map(singular);

/** Icons that suit a name, best first. The last word counts most: "goat cheese" is a cheese. */
const suggestIcons = (name, count = 8) => {
  const words = wordsOf(name);
  return ICONS.map((icon, order) => {
    const title = wordsOf(icon.name);
    const extra = wordsOf(icon.words);
    const score = words.reduce((total, word, i) => {
      const weight = i === words.length - 1 ? 1.5 : 1;
      if (title.includes(word)) {
        return total + 3 * weight;
      }
      if (extra.includes(word)) {
        return total + 2 * weight;
      }
      const starts = word.length > 2 && [...title, ...extra].some(other => other.startsWith(word));
      return total + (starts ? weight : 0);
    }, 0);
    return {icon, order, score};
  })
    .filter(match => match.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, count)
    .map(match => match.icon);
};

export {IconContext, LIBRARY, drawingOf, chosenIcons, iconFor, moreItems, suggestIcons};
