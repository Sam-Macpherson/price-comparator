import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Alert,
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import ItemPicture from '../components/ItemPicture';
import PriceTag from '../components/PriceTag';
import {Chips, Field, Header, PrimaryButton, Segmented, TextButton} from '../components/ui';
import {findInCatalog} from '../data/catalog';
import PickItemScreen from './PickItemScreen';
import {PRICE_FONT, useColors} from '../theme';
import {compare, existingName, itemKey, newId, recentNames, sameName} from '../utils/prices';
import {baseRate, DIMENSIONS, formatRate, parseAmount, UNITS, unitsFor} from '../utils/units';

const DEFAULT_UNITS = {
  weight: {rate: 'lb', size: 'kg'},
  volume: {rate: 'l', size: 'l'},
  count: {rate: 'each', size: 'each'},
};

const verdictText = ({kind, percent, best}, unit) => {
  if (kind === 'first') {
    return 'Your first price for this. Save it to compare next time.';
  }
  const reference = `${best.store} at ${formatRate(baseRate(best), unit)}`;
  return {
    better: `Best yet: ${percent}% less than ${reference}`,
    same: `Same as ${reference}`,
    worse: `${percent}% more than ${reference}`,
  }[kind];
};

/** Names already used that match what's typed; nothing once the name is complete. */
const suggestions = (names, typed) =>
  names.some(name => sameName(name, typed))
    ? []
    : names.filter(name => name.toLowerCase().includes(typed.trim().toLowerCase())).slice(0, 8);

const modeOf = record => (record.quantity !== 1 || !UNITS[record.unit].rate ? 'size' : 'rate');

/** How an item was last priced, or usually is. */
const usualPricing = (prices, name) => {
  const last = prices
    .filter(p => sameName(p.item, name))
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  if (last) {
    return {unit: last.unit, mode: modeOf(last)};
  }
  const known = findInCatalog(name);
  return known ? {unit: known.unit, mode: known.mode} : {unit: 'lb', mode: 'rate'};
};

/** Checks a price against past records as it's typed, and saves it. `record` is set when editing. */
const EntryScreen = ({prices, record, initialItem, initialQuery, onBack, onSave, onDelete}) => {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const priceRef = useRef(null);
  const start = record
    ? {unit: record.unit, mode: modeOf(record)}
    : usualPricing(prices, initialItem || '');

  const [item, setItem] = useState(record?.item || initialItem || '');
  const [store, setStore] = useState(record?.store || '');
  const [price, setPrice] = useState(record ? String(record.price) : '');
  const [mode, setMode] = useState(start.mode);
  const [quantity, setQuantity] = useState(
    record && start.mode === 'size' ? String(record.quantity) : '',
  );
  const [unit, setUnit] = useState(start.unit);
  const [choosing, setChoosing] = useState(!record && !initialItem);
  const [saving, setSaving] = useState(false);

  const [keyboardOpen, setKeyboardOpen] = useState(false);
  useEffect(() => {
    const subscriptions = [
      Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true)),
      Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false)),
    ];
    return () => subscriptions.forEach(subscription => subscription.remove());
  }, []);

  const dimension = UNITS[unit].dimension;
  const others = useMemo(() => prices.filter(p => p.id !== record?.id), [prices, record]);
  const itemNames = useMemo(() => recentNames(prices, 'item'), [prices]);
  const storeNames = useMemo(() => recentNames(prices, 'store'), [prices]);

  // Back from the menu returns to a half-filled form; with no item yet it leaves the screen.
  const canCancelChoosing = choosing && item !== '';
  useEffect(() => {
    if (!canCancelChoosing) {
      return;
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setChoosing(false);
      return true;
    });
    return () => subscription.remove();
  }, [canCancelChoosing]);

  const chooseItem = name => {
    setChoosing(false);
    setItem(name);
    // Keep what's been entered if the price is already typed in.
    if (price === '' && !sameName(name, item)) {
      const usual = usualPricing(prices, name);
      setUnit(usual.unit);
      setMode(usual.mode);
    }
  };
  const changeMode = next => {
    setMode(next);
    if (!UNITS[unit][next]) {
      setUnit(DEFAULT_UNITS[dimension][next]);
    }
  };

  const priceValue = parseAmount(price);
  const quantityValue = mode === 'rate' ? 1 : parseAmount(quantity);
  const rate =
    priceValue && quantityValue
      ? baseRate({price: priceValue, quantity: quantityValue, unit})
      : null;
  const shownUnit = UNITS[unit].rate ? unit : DEFAULT_UNITS[dimension].rate;
  const history = item.trim() ? others.filter(p => itemKey(p) === itemKey({item, unit})) : [];
  const verdict = rate !== null && item.trim() ? compare(rate, history) : null;
  const tone = {
    better: {backgroundColor: c.goodTint, color: c.good},
    worse: {backgroundColor: c.badTint, color: c.bad},
  }[verdict?.kind] || {backgroundColor: c.soft, color: c.ink};
  const ready = rate !== null && item.trim() !== '' && store.trim() !== '' && !saving;

  const save = async () => {
    setSaving(true);
    const saved = await onSave({
      id: record?.id || newId(),
      item: existingName(others, 'item', item),
      store: existingName(others, 'store', store),
      price: priceValue,
      quantity: quantityValue,
      unit,
      date: record?.date || new Date().toISOString(),
    });
    if (!saved) {
      setSaving(false);
    }
  };

  const confirmDelete = () =>
    Alert.alert('Delete this price?', `${record.item} at ${record.store}`, [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Delete', style: 'destructive', onPress: () => onDelete(record)},
    ]);

  if (choosing) {
    return (
      <PickItemScreen
        names={itemNames}
        initialQuery={initialQuery}
        onPick={chooseItem}
        onBack={item ? () => setChoosing(false) : onBack}
      />
    );
  }

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[styles.screen, {paddingTop: insets.top, backgroundColor: c.bg}]}>
      <Header
        title={record ? 'Edit price' : 'Check a price'}
        onBack={onBack}
        action={record && <TextButton text="Delete" onPress={confirmDelete} color={c.bad} />}
      />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <Pressable
          onPress={() => setChoosing(true)}
          accessibilityRole="button"
          accessibilityLabel={`Item: ${item}. Change`}
          style={({pressed}) => [styles.item, {opacity: pressed ? 0.6 : 1}]}>
          <ItemPicture name={item} size={48} />
          <Text style={[styles.itemName, {color: c.ink}]}>{item}</Text>
          <Text style={[styles.change, {color: c.muted}]}>Change</Text>
        </Pressable>
        <View style={styles.group}>
          <Field
            label="Store"
            placeholder="Costco"
            value={store}
            onChangeText={setStore}
            autoCapitalize="words"
          />
          {suggestions(storeNames, store).length > 0 && (
            <Chips
              options={suggestions(storeNames, store).map(name => ({value: name, label: name}))}
              onChange={name => {
                setStore(name);
                priceRef.current?.focus();
              }}
            />
          )}
        </View>
        <View style={styles.group}>
          <Segmented
            options={DIMENSIONS}
            value={dimension}
            onChange={next => next !== dimension && setUnit(DEFAULT_UNITS[next][mode])}
          />
          <Chips
            options={unitsFor(dimension, mode).map(id => ({
              value: id,
              label: (mode === 'size' && UNITS[id].sizeLabel) || UNITS[id].label,
            }))}
            value={unit}
            onChange={setUnit}
          />
          <View style={styles.amounts}>
            <Field
              ref={priceRef}
              label={
                mode === 'size'
                  ? 'Total price'
                  : unit === 'each'
                  ? 'Price each'
                  : `Price per ${UNITS[unit].label}`
              }
              prefix="$"
              placeholder="0.00"
              value={price}
              onChangeText={setPrice}
              keyboardType="decimal-pad"
              style={styles.amount}
              inputStyle={styles.amountInput}
            />
            {mode === 'size' && (
              <Field
                label={`Size (${UNITS[unit].sizeLabel || UNITS[unit].label})`}
                placeholder="0"
                value={quantity}
                onChangeText={setQuantity}
                keyboardType="decimal-pad"
                style={styles.amount}
                inputStyle={styles.amountInput}
              />
            )}
          </View>
          <TextButton
            text={
              mode === 'rate' ? 'Enter a package total instead' : 'Enter a price per unit instead'
            }
            onPress={() => changeMode(mode === 'rate' ? 'size' : 'rate')}
            color={c.muted}
          />
        </View>
        {rate !== null && (
          <PriceTag
            title="Works out to"
            rate={rate}
            unit={shownUnit}
            otherUnits={unitsFor(dimension, 'rate').filter(id => id !== shownUnit)}
          />
        )}
      </ScrollView>
      <View
        style={[
          styles.bottom,
          {paddingBottom: (keyboardOpen ? 0 : insets.bottom) + 12, borderColor: c.line},
        ]}>
        {verdict && (
          <Text accessibilityLiveRegion="polite" style={[styles.verdict, tone]}>
            {verdictText(verdict, shownUnit)}
          </Text>
        )}
        <PrimaryButton text="Save price" onPress={save} disabled={!ready} />
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  screen: {flex: 1},
  content: {paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, gap: 22},
  group: {gap: 12},
  item: {flexDirection: 'row', alignItems: 'center', gap: 14},
  itemName: {flex: 1, fontSize: 20, lineHeight: 26, fontWeight: '700'},
  change: {fontSize: 16, fontWeight: '600'},
  amounts: {flexDirection: 'row', gap: 12},
  amount: {flex: 1},
  amountInput: {...PRICE_FONT, fontSize: 28},
  bottom: {paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, gap: 12},
  verdict: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
    borderRadius: 12,
    overflow: 'hidden',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
});

export default EntryScreen;
