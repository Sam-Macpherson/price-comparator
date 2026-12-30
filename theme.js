import {Appearance, useColorScheme} from 'react-native';

// Bright orange is reserved for the main action; the price tag is a softer shade of it. ON_ORANGE is used on it in both themes.
// `lines` color stores in charts, in a fixed order checked for color blindness on each `bg`.
const LIGHT = {
  bg: '#FFFFFF',
  orange: '#FF6B0A',
  orangePressed: '#E85C00',
  onOrange: '#1F1410',
  knob: '#FFFFFF',
  tag: '#FFC592',
  tagLine: '#D98B4B',
  string: '#6B3A1E',
  soft: '#FFF0E4',
  line: '#F0DFD2',
  ink: '#1F1410',
  muted: '#7A6358',
  good: '#0B6E5B',
  goodTint: '#DDF3EC',
  bad: '#8A1C4A',
  badTint: '#FBE4EC',
  lines: ['#E85C00', '#2A78D6', '#0B8F6F', '#8E2F8E'],
};

const DARK = {
  bg: '#17100C',
  orange: '#FF7A1F',
  orangePressed: '#FF9447',
  onOrange: '#1F1410',
  knob: '#FFF3EA',
  tag: '#F0B080',
  tagLine: '#B8713A',
  string: '#FFF3EA',
  soft: '#2A1D15',
  line: '#3A2A20',
  ink: '#FFF3EA',
  muted: '#B89C8B',
  good: '#6FD6BB',
  goodTint: '#12352C',
  bad: '#FF9DB5',
  badTint: '#3D1626',
  lines: ['#F0701A', '#5B8FF0', '#007A5E', '#D9559F'],
};

const useColors = () => (useColorScheme() === 'dark' ? DARK : LIGHT);

const THEME_OPTIONS = [
  {value: 'unspecified', label: 'Match phone'},
  {value: 'light', label: 'Light'},
  {value: 'dark', label: 'Dark'},
];

/** Applies app-wide, including system dialogs. Unknown choices follow the phone. */
const applyTheme = choice => {
  const known = THEME_OPTIONS.some(option => option.value === choice);
  Appearance.setColorScheme(known ? choice : 'unspecified');
  return known ? choice : 'unspecified';
};

// Condensed and heavy, like the numbers on a shelf tag.
const PRICE_FONT = {fontFamily: 'sans-serif-condensed', fontWeight: '700'};

export {THEME_OPTIONS, applyTheme, useColors, PRICE_FONT};
