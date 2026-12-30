import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Alert, BackHandler, StatusBar, StyleSheet, Text, View} from 'react-native';
import {PrimaryButton} from './components/ui';
import EntryScreen from './screens/EntryScreen';
import HomeScreen from './screens/HomeScreen';
import ItemScreen from './screens/ItemScreen';
import SettingsScreen from './screens/SettingsScreen';
import {loadPrices, loadTheme, savePrices, saveTheme} from './storage/storage';
import {applyTheme, useColors} from './theme';
import {exportBackup, importBackup} from './utils/backup';
import {groupItems, itemKey} from './utils/prices';

const DEFAULT_VIEW_UNITS = {weight: 'lb', volume: 'l', count: 'each'};

const App = () => {
  const c = useColors();
  const [prices, setPrices] = useState(null);
  const [themeChoice, setThemeChoice] = useState(null);
  const [failed, setFailed] = useState(false);
  const [viewUnits, setViewUnits] = useState(DEFAULT_VIEW_UNITS);
  // Screens above home, e.g. [{name: 'item', key}, {name: 'entry', record}].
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
      setStack([{name: 'item', key: itemKey(record)}]);
    }
    return saved;
  };

  const remove = async record => {
    const next = prices.filter(p => p.id !== record.id);
    if (await update(next)) {
      const key = itemKey(record);
      setStack(next.some(p => itemKey(p) === key) ? [{name: 'item', key}] : []);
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
    const item = screen && items.find(i => i.key === screen.key);
    if (item) {
      const unit = viewUnits[item.dimension];
      return (
        <ItemScreen
          item={item}
          unit={unit}
          onUnit={next => setViewUnits({...viewUnits, [item.dimension]: next})}
          onBack={pop}
          onAdd={() => push({name: 'entry', item: item.name})}
          onEdit={record => push({name: 'entry', record})}
        />
      );
    }
    return (
      <HomeScreen
        prices={prices}
        unitFor={i => viewUnits[i.dimension]}
        onOpen={i => push({name: 'item', key: i.key})}
        onAdd={name => push({name: 'entry', query: name})}
        onSettings={() => push({name: 'settings'})}
      />
    );
  };

  return (
    <>
      <StatusBar barStyle={c.bg === '#FFFFFF' ? 'dark-content' : 'light-content'} />
      {renderScreen()}
    </>
  );
};

const styles = StyleSheet.create({
  message: {flex: 1, justifyContent: 'center', padding: 20, gap: 20},
  messageText: {fontSize: 18, textAlign: 'center'},
});

export default App;
