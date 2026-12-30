import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Alert,
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import ItemPicture from '../components/ItemPicture';
import PriceTag from '../components/PriceTag';
import {Chips, Field, Header, PrimaryButton, Segmented, TextButton} from '../components/ui';
import {findInCatalog, toggleTrait, traitsFor} from '../data/catalog';
import PickIconScreen from './PickIconScreen';
import PickItemScreen from './PickItemScreen';
import {PRICE_FONT, useColors} from '../theme';
import {chosenIcons} from '../utils/icons';
import {
  clean,
  compare,
  existingName,
  fullName,
  itemKey,
  lastAt,
  nameKey,
  newId,
  recentNames,
  sameName,
  formatDate,
  lowestSale,
} from '../utils/prices';
import {baseRate, DIMENSIONS, formatRate, parseAmount, UNITS, unitsFor} from '../utils/units';

const DEFAULT_UNITS = {
  weight: {rate: 'lb', size: 'kg'},
  volume: {rate: 'l', size: 'l'},
  count: {rate: 'each', size: 'each'},
};

const ADD_OWN = '';

const joined = text => text.replace('/', '/\u2060').replace(/ /g, '\u00a0');

const verdictText = ({kind, percent, best}, unit, name) => {
  if (kind === 'first') {
    return `Your first price for ${name}. Save it to compare next time.`;
  }
  // Joined so a rate like $1.57/L never splits across lines.
  const reference = `${best.store} at ${joined(formatRate(baseRate(best), unit))}${
    best.sale ? ' on sale' : ''
  }`;
  return {
    better: `${percent}% less than ${reference}`,
    same: `Same as ${reference}`,
    worse: `${percent}% more than ${reference}`,
  }[kind];
};

/** Names already used that match what's typed; nothing once it's written the same way. */
const suggestions = (names, typed) =>
  names.includes(clean(typed))
    ? []
    : names.filter(name => nameKey(name).includes(nameKey(typed))).slice(0, 8);

const modeOf = record => (record.quantity !== 1 || !UNITS[record.unit].rate ? 'size' : 'rate');

/** Packages of a set size (a dozen eggs), unlike meat, where every package weighs differently. */
const hasSetSize = ({item, quantity}) => quantity === 100 || findInCatalog(item)?.mode !== 'rate';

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

/** Qualifiers for the item: the usual ones, any used with it before, and a box for new ones. */
const TraitPicker = ({item, prices, traits, onTraits, own, onOwn}) => {
  const [adding, setAdding] = useState(false);
  const used = prices.filter(p => sameName(p.item, item)).flatMap(p => p.traits || []);
  const options = [...traitsFor(item), ...used, ...traits].filter(
    (trait, i, all) => all.findIndex(other => sameName(other, trait)) === i,
  );
  const add = () => {
    const trait = clean(own);
    if (trait && !traits.some(t => sameName(t, trait))) {
      onTraits(toggleTrait(item, traits, trait));
    }
    onOwn('');
    setAdding(false);
  };
  return (
    <View style={styles.group}>
      <Chips
        wrap
        options={[
          ...options.map(trait => ({value: trait, label: trait})),
          ...(adding ? [] : [{value: ADD_OWN, label: '+ Other'}]),
        ]}
        value={traits}
        onChange={trait =>
          trait === ADD_OWN ? setAdding(true) : onTraits(toggleTrait(item, traits, trait))
        }
      />
      {adding && (
        <Field
          autoFocus
          placeholder="Grass-fed, organic, a brand…"
          value={own}
          onChangeText={onOwn}
          onSubmitEditing={add}
          onEndEditing={add}
          returnKeyType="done"
          autoCapitalize="sentences"
        />
      )}
    </View>
  );
};

/** Checks a price against past records as it's typed, and saves it. `record` is set when editing. */
const EntryScreen = ({
  prices,
  record,
  initialItem,
  initialTraits,
  initialQuery,
  onBack,
  onSave,
  onDelete,
}) => {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const priceRef = useRef(null);
  const start = record
    ? {unit: record.unit, mode: modeOf(record)}
    : usualPricing(prices, initialItem || '');

  const [item, setItem] = useState(record?.item || initialItem || '');
  const [chosenTraits, setTraits] = useState(record?.traits || initialTraits || []);
  // Whether you chose these yourself, in which case picking a store leaves them alone.
  const [traitsSet, setTraitsSet] = useState(!!record || !!initialTraits);
  const [pricingSet, setPricingSet] = useState(!!record);
  const [ownTrait, setOwnTrait] = useState('');
  const [store, setStore] = useState(record?.store || '');
  const [price, setPrice] = useState(record ? String(record.price) : '');
  const [mode, setMode] = useState(start.mode);
  const [quantity, setQuantity] = useState(
    record && start.mode === 'size' ? String(record.quantity) : '',
  );
  const [unit, setUnit] = useState(start.unit);
  const [choosing, setChoosing] = useState(!record && !initialItem);
  // A new item's name while its icon is being chosen, then the icon.
  const [naming, setNaming] = useState(null);
  const [newIcon, setNewIcon] = useState(null);
  const [sale, setSale] = useState(!!record?.sale);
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
  const canCancelChoosing = choosing && (item !== '' || naming !== null);
  useEffect(() => {
    if (!canCancelChoosing) {
      return;
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (naming !== null) {
        setNaming(null);
      } else {
        setChoosing(false);
      }
      return true;
    });
    return () => subscription.remove();
  }, [canCancelChoosing, naming]);

  // One still being typed counts, so saving without pressing Done doesn't lose it.
  const typedTrait = clean(ownTrait);
  const traits =
    typedTrait && !chosenTraits.some(t => sameName(t, typedTrait))
      ? toggleTrait(item, chosenTraits, typedTrait)
      : chosenTraits;

  /** Sets qualifiers and pricing the way this store last had them. Never the price itself. */
  const fillFrom = (name, storeName, chosen, keepPricing) => {
    const last =
      lastAt(prices, {item: name, store: storeName, traits: chosen}) ||
      lastAt(prices, {item: name, store: storeName});
    if (record || !last) {
      return;
    }
    if (!chosen) {
      setTraits(last.traits || []);
    }
    if (!keepPricing && price === '') {
      const lastMode = modeOf(last);
      setUnit(last.unit);
      setMode(lastMode);
      setQuantity(lastMode === 'size' && hasSetSize(last) ? String(last.quantity) : '');
    }
  };
  const changeStore = name => {
    setStore(name);
    fillFrom(name && item, name, traitsSet ? traits : undefined, pricingSet);
  };
  const changeTraits = next => {
    setTraitsSet(true);
    setTraits(next);
  };

  const chooseItem = (name, named = [], icon = null) => {
    setChoosing(false);
    setNaming(null);
    setNewIcon(icon);
    setItem(name);
    if (!sameName(name, item) || named.length > 0) {
      setTraits(named);
      setTraitsSet(named.length > 0);
    }
    // Keep what's been entered if the price is already typed in.
    if (price === '' && !sameName(name, item)) {
      const usual = usualPricing(prices, name);
      setUnit(usual.unit);
      setMode(usual.mode);
      setQuantity('');
      setPricingSet(false);
      fillFrom(name, store, named.length > 0 ? named : undefined, false);
    }
  };
  const changeUnit = next => {
    setPricingSet(true);
    setUnit(next);
  };
  const changeMode = next => {
    setPricingSet(true);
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
  const key = itemKey({item, unit, traits});
  const history = item.trim() ? others.filter(p => itemKey(p) === key) : [];
  const lastHere = record ? undefined : lastAt(history, {item, store});
  const verdict = rate !== null && item.trim() ? compare(rate, history) : null;
  const bestSale = rate !== null ? lowestSale(history) : undefined;
  const tone = {
    better: {backgroundColor: c.goodTint, color: c.good},
    worse: {backgroundColor: c.badTint, color: c.bad},
  }[verdict?.kind] || {backgroundColor: c.soft, color: c.ink};
  const ready = rate !== null && item.trim() !== '' && store.trim() !== '' && !saving;

  const save = async () => {
    setSaving(true);
    const icon = newIcon || chosenIcons(prices).get(nameKey(item));
    const saved = await onSave({
      id: record?.id || newId(),
      item: existingName(others, 'item', item),
      store: existingName(others, 'store', store),
      price: priceValue,
      quantity: quantityValue,
      unit,
      date: record?.date || new Date().toISOString(),
      ...(sale && {sale: true}),
      ...(traits.length > 0 && {traits}),
      ...(icon && {icon}),
    });
    if (!saved) {
      setSaving(false);
    }
  };

  const confirmDelete = () =>
    Alert.alert('Delete this price?', `${fullName(record)} at ${record.store}`, [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Delete', style: 'destructive', onPress: () => onDelete(record)},
    ]);

  if (choosing && naming !== null) {
    return (
      <PickIconScreen
        name={naming}
        onPick={icon => chooseItem(naming, [], icon)}
        onBack={() => setNaming(null)}
      />
    );
  }

  if (choosing) {
    return (
      <PickItemScreen
        names={itemNames}
        initialQuery={initialQuery}
        onPick={chooseItem}
        onNew={setNaming}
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
          <ItemPicture name={item} traits={traits} icon={newIcon} size={48} />
          <Text style={[styles.itemName, {color: c.ink}]}>{item}</Text>
          <Text style={[styles.change, {color: c.muted}]}>Change</Text>
        </Pressable>
        <TraitPicker
          key={item}
          item={item}
          prices={prices}
          traits={chosenTraits}
          onTraits={changeTraits}
          own={ownTrait}
          onOwn={text => {
            setTraitsSet(true);
            setOwnTrait(text);
          }}
        />
        <View style={styles.group}>
          <Field
            label="Store"
            placeholder="Store name"
            value={store}
            onChangeText={changeStore}
            autoCapitalize="words"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => priceRef.current?.focus()}
          />
          {suggestions(storeNames, store).length > 0 && (
            <Chips
              options={suggestions(storeNames, store).map(name => ({value: name, label: name}))}
              onChange={name => {
                changeStore(name);
                priceRef.current?.focus();
              }}
            />
          )}
          {lastHere && (
            <Text style={[styles.lastHere, {color: c.muted}]}>
              Last here: {joined(formatRate(baseRate(lastHere), shownUnit))}
              {lastHere.sale ? ' on sale' : ''},{' '}
              {formatDate(lastHere.date).replace('Today', 'today')}
            </Text>
          )}
        </View>
        <View style={styles.group}>
          <Segmented
            options={DIMENSIONS}
            value={dimension}
            onChange={next => next !== dimension && changeUnit(DEFAULT_UNITS[next][mode])}
          />
          <Chips
            options={unitsFor(dimension, mode).map(id => ({
              value: id,
              label: (mode === 'size' && UNITS[id].sizeLabel) || UNITS[id].label,
            }))}
            value={unit}
            onChange={changeUnit}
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
                onChangeText={text => {
                  setPricingSet(true);
                  setQuantity(text);
                }}
                keyboardType="decimal-pad"
                style={styles.amount}
                inputStyle={styles.amountInput}
              />
            )}
          </View>
          <View style={styles.sale}>
            <Text style={[styles.saleText, {color: c.ink}]}>On sale</Text>
            <Switch
              accessibilityLabel="On sale"
              value={sale}
              onValueChange={setSale}
              trackColor={{false: c.line, true: c.orange}}
              thumbColor={c.knob}
            />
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
            {verdictText(verdict, shownUnit, fullName({item, traits}))}
            {bestSale &&
              `\nLowest sale: ${joined(formatRate(baseRate(bestSale), shownUnit))} at ${
                bestSale.store
              }, ${formatDate(bestSale.date)}`}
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
  sale: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
  },
  saleText: {fontSize: 17, fontWeight: '600'},
  lastHere: {fontSize: 15, lineHeight: 21},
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
