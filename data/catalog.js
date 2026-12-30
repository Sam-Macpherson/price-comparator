import {sameName} from '../utils/prices';

// `unit` and `mode` are how the item is usually priced: a shelf rate ("rate") or a package total
// for a size ("size"). They're only starting points; both can be changed for each price.
const BY_WEIGHT = {unit: 'lb', mode: 'rate'};
const PACKAGE = {unit: 'g', mode: 'size'};
const byWeight = (art, name) => ({art, name, ...BY_WEIGHT});
const packaged = (art, name, unit = PACKAGE.unit) => ({art, name, mode: 'size', unit});

const CATALOG = [
  {
    title: 'Beef',
    items: [
      byWeight('ribeye', 'Ribeye'),
      byWeight('striploin', 'Striploin'),
      byWeight('tbone', 'T-bone'),
      byWeight('sirloin', 'Sirloin'),
      byWeight('flank', 'Flank steak'),
      byWeight('beefTenderloin', 'Beef tenderloin'),
      byWeight('brisket', 'Brisket'),
      byWeight('groundBeef', 'Ground beef'),
    ],
  },
  {
    title: 'Chicken',
    items: [
      byWeight('chickenBreast', 'Chicken breast, boneless skinless'),
      byWeight('chickenBreastBoneIn', 'Chicken breast, bone-in skin-on'),
      byWeight('chickenThigh', 'Chicken thigh, boneless skinless'),
      byWeight('chickenThighBoneIn', 'Chicken thigh, bone-in skin-on'),
      byWeight('drumstick', 'Drumsticks'),
      byWeight('wholeChicken', 'Whole chicken'),
    ],
  },
  {
    title: 'Pork',
    items: [
      byWeight('porkChop', 'Pork chop'),
      byWeight('porkTenderloin', 'Pork tenderloin'),
      byWeight('ribs', 'Pork ribs'),
      packaged('bacon', 'Bacon'),
    ],
  },
  {
    title: 'Seafood',
    items: [byWeight('salmon', 'Salmon'), packaged('shrimp', 'Shrimp')],
  },
  {
    title: 'Dairy and eggs',
    items: [
      packaged('milk', 'Milk', 'l'),
      packaged('eggs', 'Eggs', 'each'),
      packaged('butter', 'Butter'),
      packaged('cheese', 'Cheese'),
      packaged('yogurt', 'Yogurt'),
    ],
  },
  {
    title: 'Produce and pantry',
    items: [
      byWeight('potatoes', 'Potatoes'),
      byWeight('onions', 'Onions'),
      byWeight('apples', 'Apples'),
      byWeight('bananas', 'Bananas'),
      packaged('rice', 'Rice', 'kg'),
      packaged('coffee', 'Coffee'),
      packaged('oliveOil', 'Olive oil', 'l'),
    ],
  },
];

const findInCatalog = name =>
  CATALOG.flatMap(section => section.items).find(item => sameName(item.name, name));

export {CATALOG, findInCatalog};
