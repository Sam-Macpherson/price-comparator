import {recentNames, sameName} from '../utils/prices';

// `unit` and `mode` are how the item is usually priced: a shelf rate ("rate") or a package total
// for a size ("size"). They're only starting points; both can be changed for each price.
//
// `traits` are the qualifiers offered for an item, in groups where at most one can apply, and
// `traitArt` is the drawing to use instead when one of them is chosen.
const byWeight = (art, name, traits = [], traitArt = {}) => ({
  art,
  name,
  traits,
  traitArt,
  unit: 'lb',
  mode: 'rate',
});
const packaged = (art, name, unit, traits = [], traitArt = {}) => ({
  art,
  name,
  traits,
  traitArt,
  unit,
  mode: 'size',
});

const byBunch = (art, name, traits, traitArt) => ({
  ...byWeight(art, name, traits, traitArt),
  unit: 'each',
});

const GRADES = ['AAA', 'Prime', 'Wagyu'];
const BONE = ['Boneless', 'Bone-in'];
const SKIN = ['Skinless', 'Skin-on'];
const FROZEN = ['Fresh', 'Frozen'];

const CATALOG = [
  {
    title: 'Beef',
    items: [
      byWeight('ribeye', 'Ribeye', [['Cap on', 'Cap off', 'Cap only'], ['Bone-in'], GRADES], {
        'Cap off': 'ribeyeCapOff',
        'Cap only': 'ribeyeCap',
      }),
      byWeight('ribRoast', 'Rib roast', [BONE, ['Cap on', 'Cap off'], GRADES]),
      byWeight('striploin', 'Striploin', [['Bone-in'], GRADES]),
      byWeight('tbone', 'T-bone', [GRADES]),
      byWeight('sirloin', 'Sirloin', [GRADES]),
      byWeight('flank', 'Flank steak', [GRADES]),
      byWeight('beefTenderloin', 'Beef tenderloin', [['Whole', 'Steaks'], GRADES]),
      byWeight('brisket', 'Brisket', [['Whole', 'Flat', 'Point'], GRADES]),
      byWeight('groundBeef', 'Ground beef', [['Regular', 'Medium', 'Lean', 'Extra lean']]),
    ],
  },
  {
    title: 'Chicken',
    items: [
      byWeight('chickenBreast', 'Chicken breast', [BONE, SKIN], {
        'Bone-in': 'chickenBreastBoneIn',
      }),
      byWeight('chickenThigh', 'Chicken thigh', [BONE, SKIN], {'Bone-in': 'chickenThighBoneIn'}),
      byWeight('drumstick', 'Drumsticks'),
      byWeight('wholeChicken', 'Whole chicken'),
    ],
  },
  {
    title: 'Pork',
    items: [
      byWeight('porkChop', 'Pork chop', [BONE]),
      byWeight('porkTenderloin', 'Pork tenderloin'),
      byWeight('ribs', 'Pork ribs', [['Back', 'Side']]),
      packaged('bacon', 'Bacon', 'g', [['Thick cut']]),
    ],
  },
  {
    title: 'Deli',
    items: [
      {
        ...byWeight('deliMeat', 'Deli slices', [
          ['Ham', 'Turkey', 'Chicken', 'Roast beef', 'Salami', 'Pastrami', 'Prosciutto', 'Bologna'],
        ]),
        unit: '100g',
      },
    ],
  },
  {
    title: 'Seafood',
    items: [
      byWeight('fish', 'Salmon', [['Atlantic', 'Sockeye'], FROZEN]),
      byWeight('fish', 'Cod', [FROZEN]),
      byWeight('fish', 'Trout', [FROZEN]),
      packaged('shrimp', 'Shrimp', 'g', [
        ['Raw', 'Cooked'],
        ['Shell-on', 'Peeled'],
      ]),
    ],
  },
  {
    title: 'Dairy and eggs',
    items: [
      packaged('milk', 'Milk', 'l', [['Skim', '1%', '2%', 'Whole']]),
      packaged('eggs', 'Eggs', 'each', [
        ['Large', 'Extra large'],
        ['Free-run', 'Free-range'],
      ]),
      packaged('butter', 'Butter', 'g', [['Salted', 'Unsalted']]),
    ],
  },
  {
    title: 'Produce',
    items: [
      byWeight('potatoes', 'Potatoes', [['Russet', 'Yukon Gold', 'Red', 'Baby']], {
        Russet: 'russet',
        Baby: 'babyPotatoes',
      }),
      byWeight('onions', 'Onions', [['Yellow', 'Red', 'White', 'Spanish']]),
      byWeight('bellPepper', 'Bell peppers', [['Red', 'Green', 'Yellow', 'Orange']]),
      byBunch('greenOnions', 'Green onions'),
      byBunch('cilantro', 'Cilantro'),
      byBunch('parsley', 'Parsley', [['Curly', 'Italian']], {Italian: 'parsleyItalian'}),
      byWeight('apples', 'Apples', [['Gala', 'Fuji', 'Honeycrisp', 'Granny Smith']]),
      byWeight('bananas', 'Bananas'),
    ],
  },
  {
    title: 'Pantry',
    items: [
      packaged('rice', 'Rice', 'kg', [
        [
          'Long grain',
          'Short grain',
          'Basmati',
          'Jasmine',
          'Sushi',
          'Calrose',
          'Arborio',
          'Parboiled',
          'Sticky',
          'Wild',
        ],
        ['White', 'Brown'],
      ]),
      packaged(
        'penne',
        'Pasta',
        'g',
        [
          [
            'Spaghetti',
            'Penne',
            'Fusilli',
            'Farfalle',
            'Macaroni',
            'Shells',
            'Lasagna',
            'Linguine',
            'Rigatoni',
          ],
          ['Fresh'],
        ],
        {
          Spaghetti: 'spaghetti',
          Linguine: 'spaghetti',
          Fusilli: 'fusilli',
          Farfalle: 'farfalle',
          Macaroni: 'macaroni',
          Shells: 'pastaShells',
          Lasagna: 'lasagna',
        },
      ),
      packaged('flour', 'Flour', 'kg', [
        [
          'All-purpose',
          'Bread',
          'Whole wheat',
          'Cake and pastry',
          'Self-rising',
          '00',
          'Rye',
          'Almond',
        ],
        ['Bleached', 'Unbleached'],
      ]),
      packaged('oliveOil', 'Olive oil', 'l', [['Extra virgin']]),
      packaged('coffee', 'Coffee beans', 'g'),
    ],
  },
];

const findInCatalog = name =>
  CATALOG.flatMap(section => section.items).find(item => sameName(item.name, name));

const artFor = (name, traits = []) => {
  const known = findInCatalog(name);
  const special = traits.find(trait => known?.traitArt[trait]);
  return special ? known.traitArt[special] : known?.art;
};

const traitsFor = name => findInCatalog(name)?.traits.flat() || [];

/** Adds a qualifier, replacing any it can't go with (cap on and cap off); removes it if chosen. */
const toggleTrait = (name, chosen, trait) => {
  const without = chosen.filter(t => !sameName(t, trait));
  if (without.length < chosen.length) {
    return without;
  }
  const groups = findInCatalog(name)?.traits || [];
  const group = groups.find(options => options.some(option => sameName(option, trait))) || [];
  const spelled = group.find(option => sameName(option, trait)) || trait;
  return [...without.filter(t => !group.includes(t)), spelled];
};

const wordsIn = text => text.trim().toLowerCase().split(/\s+/).filter(Boolean);

/**
 * How a search matches an item: null if it doesn't, otherwise the qualifiers it names ("red onions"
 * is Onions with Red) and whether that accounts for every word.
 */
const matchItem = (name, query) => {
  const words = wordsIn(query);
  const options = traitsFor(name);
  const text = [name, ...options].join(' ').toLowerCase();
  if (!words.every(word => text.includes(word))) {
    return null;
  }
  const traits = options
    .filter(option => wordsIn(option).every(word => words.includes(word)))
    .reduce((chosen, option) => toggleTrait(name, chosen, option), []);
  const named = wordsIn([name, ...traits].join(' '));
  return {traits, exact: words.every(word => named.includes(word))};
};

const COMMON = [
  'Ribeye',
  'Ground beef',
  'Chicken thigh',
  'Pork chop',
  'Salmon',
  'Eggs',
  'Milk',
  'Butter',
];

/** Eight items to offer up front: the latest ones recorded, topped up with common ones. */
const quickPicks = prices => {
  const recent = recentNames(prices, 'item');
  const others = COMMON.filter(name => !recent.some(used => sameName(used, name)));
  return [...recent, ...others].slice(0, COMMON.length);
};

export {CATALOG, findInCatalog, artFor, traitsFor, toggleTrait, matchItem, quickPicks};
