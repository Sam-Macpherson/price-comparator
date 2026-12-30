import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Alert, BackHandler, StatusBar, StyleSheet, Text, View} from 'react-native';
import {PrimaryButton} from './components/ui';
import EntryScreen from './screens/EntryScreen';
import HomeScreen from './screens/HomeScreen';
import ItemScreen from './screens/ItemScreen';
import PickIconScreen from './screens/PickIconScreen';
import SettingsScreen from './screens/SettingsScreen';
import {loadPrices, loadTheme, savePrices, saveTheme} from './storage/storage';
import {applyTheme, useColors} from './theme';
import {exportBackup, importBackup} from './utils/backup';
import {chosenIcons, IconContext} from './utils/icons';
import {baseKey, groupItems, itemKey, sameName} from './utils/prices';

const DEFAULT_VIEW_UNITS = {weight: 'lb', volume: 'l', count: 'each'};

const App = () => {
  const c = useColors();
  const [prices, setPrices] = useState(null);
  const [themeChoice, setThemeChoice] = useState(null);
  const [homeView, setHomeView] = useState('recent');
  const [failed, setFailed] = useState(false);
  const [viewUnits, setViewUnits] = useState(DEFAULT_VIEW_UNITS);
  // Screens above home, e.g. [{name: 'item', base, key}, {name: 'entry', record}].
  const [stack, setStack] = useState([]);
  const screen = stack[stack.length - 1];

  const load = useCallback(() => {
    setFailed(false);
    loadPrices().then(setPrices, () => setFailed(true));
  }, []);
  useEffect(load, [load]);
  useEffect(() => {
    loadTheme().then(choice => setThemeChoice(applyTheme(choice)));
  }, []);

  const changeTheme = choice => {
    setThemeChoice(applyTheme(choice));
    saveTheme(choice);
  };

  const push = next => setStack(current => [...current, next]);
  const pop = useCallback(() => setStack(current => current.slice(0, -1)), []);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length === 0) {
        return false;
      }
      pop();
      return true;
    });
    return () => subscription.remove();
  }, [stack.length, pop]);

  const items = useMemo(() => groupItems(prices || []), [prices]);
  const icons = useMemo(() => chosenIcons(prices || []), [prices]);

  /** Stores the new list, and only shows it once it's safely saved. */
  const update = async next => {
    try {
      await savePrices(next);
      setPrices(next);
      return true;
    } catch (e) {
      Alert.alert("Couldn't save", e.message);
      return false;
    }
  };

  const save = async record => {
    const saved = await update([...prices.filter(p => p.id !== record.id), record]);
    if (saved) {
      setStack([{name: 'item', base: baseKey(record), key: itemKey(record)}]);
    }
    return saved;
  };

  const remove = async record => {
    const next = prices.filter(p => p.id !== record.id);
    if (await update(next)) {
      const base = baseKey(record);
      const left = next.some(p => baseKey(p) === base);
      setStack(left ? [{name: 'item', base, key: itemKey(record)}] : []);
    }
  };

  const changeIcon = async (name, key) => {
    const changed = await update(
      prices.map(record => {
        if (!sameName(record.item, name)) {
          return record;
        }
        const {icon, ...rest} = record;
        return key ? {...rest, icon: key} : rest;
      }),
    );
    if (changed) {
      pop();
    }
  };

  const openItem = item => push({name: 'item', base: item.baseKey, key: item.key});

  /** Opens an item's profile, at the kind recorded last. With no prices yet, starts its first. */
  const pickItem = name => {
    const recorded = items.find(item => sameName(item.name, name));
    if (recorded) {
      openItem(recorded);
    } else {
      push({name: 'entry', item: name});
    }
  };

  const renderScreen = () => {
    if (failed) {
      return (
        <View style={[styles.message, {backgroundColor: c.bg}]}>
          <Text style={[styles.messageText, {color: c.ink}]}>Your prices couldn’t be loaded.</Text>
          <PrimaryButton text="Try again" onPress={load} />
        </View>
      );
    }
    if (prices === null || themeChoice === null) {
      return <View style={[styles.message, {backgroundColor: c.bg}]} />;
    }
    if (screen?.name === 'entry') {
      return (
        <EntryScreen
          prices={prices}
          record={screen.record}
          initialItem={screen.item}
          initialTraits={screen.traits}
          initialQuery={screen.query}
          onBack={pop}
          onSave={save}
          onDelete={remove}
        />
      );
    }
    if (screen?.name === 'settings') {
      return (
        <SettingsScreen
          themeChoice={themeChoice}
          onTheme={changeTheme}
          priceCount={prices.length}
          onExport={() => exportBackup(prices)}
          onImport={() => importBackup(prices, update)}
          onBack={pop}
        />
      );
    }
    if (screen?.name === 'icon') {
      return (
        <PickIconScreen
          name={screen.item}
          onPick={key => changeIcon(screen.item, key)}
          onBack={pop}
        />
      );
    }
    const kinds = items.filter(i => i.baseKey === screen?.base);
    const item = kinds.find(i => i.key === screen.key) || kinds[0];
    if (item) {
      const unit = viewUnits[item.dimension];
      return (
        <ItemScreen
          item={item}
          kinds={kinds}
          onKind={i => setStack([...stack.slice(0, -1), {...screen, key: i.key}])}
          unit={unit}
          onUnit={next => setViewUnits({...viewUnits, [item.dimension]: next})}
          onBack={pop}
          onAdd={() => push({name: 'entry', item: item.name, traits: item.traits})}
          onEdit={record => push({name: 'entry', record})}
          onIcon={() => push({name: 'icon', item: item.name})}
        />
      );
    }
    return (
      <HomeScreen
        prices={prices}
        view={homeView}
        onView={setHomeView}
        unitFor={i => viewUnits[i.dimension]}
        onOpen={openItem}
        onQuickPick={pickItem}
        onAdd={name => push({name: 'entry', query: name})}
        onSettings={() => push({name: 'settings'})}
      />
    );
  };

  return (
    <>
      <StatusBar barStyle={c.bg === '#FFFFFF' ? 'dark-content' : 'light-content'} />
      <IconContext.Provider value={icons}>{renderScreen()}</IconContext.Provider>
    </>
  );
};

const styles = StyleSheet.create({
  message: {flex: 1, justifyContent: 'center', padding: 20, gap: 20},
  messageText: {fontSize: 18, textAlign: 'center'},
});

export default App;
