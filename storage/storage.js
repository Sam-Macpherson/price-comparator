import AsyncStorage from '@react-native-async-storage/async-storage';

const PRICES_KEY = 'prices';
const THEME_KEY = 'theme';

// Errors are left to reach the caller: treating a failed read as "no prices" would let the next
// save overwrite everything.
const loadPrices = async () => {
  const value = await AsyncStorage.getItem(PRICES_KEY);
  return value === null ? [] : JSON.parse(value);
};

const savePrices = prices => AsyncStorage.setItem(PRICES_KEY, JSON.stringify(prices));

// Losing the theme choice is harmless, so failures just fall back to the phone's theme.
const loadTheme = () => AsyncStorage.getItem(THEME_KEY).catch(() => null);
const saveTheme = choice => AsyncStorage.setItem(THEME_KEY, choice).catch(() => {});

export {loadPrices, savePrices, loadTheme, saveTheme};
