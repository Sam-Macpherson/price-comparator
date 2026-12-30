import React, {useMemo, useState} from 'react';
import {FlatList, Pressable, StyleSheet, Text, View} from 'react-native';
import Svg, {Circle, Path} from 'react-native-svg';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import ItemGrid from '../components/ItemGrid';
import ItemPicture from '../components/ItemPicture';
import {Field, PrimaryButton, Segmented} from '../components/ui';
import {quickPicks} from '../data/catalog';
import {PRICE_FONT, useColors} from '../theme';
import {formatDate, fullName, groupItems, lowestSale} from '../utils/prices';
import {baseRate, formatMoney, rateIn, UNITS} from '../utils/units';

const RowName = ({name, traits = []}) => {
  const c = useColors();
  return (
    <>
      <Text style={[styles.name, {color: c.ink}]} numberOfLines={2}>
        {name}
      </Text>
      {traits.length > 0 && (
        <Text style={[styles.traits, {color: c.ink}]}>{traits.join(', ')}</Text>
      )}
    </>
  );
};

const ItemRow = ({item, unit, onPress}) => {
  const c = useColors();
  const best = item.stores[0];
  const others = item.stores.length - 1;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({pressed}) => [
        styles.row,
        {borderColor: c.line, backgroundColor: pressed ? c.soft : c.bg},
      ]}>
      <ItemPicture name={item.name} traits={item.traits} />
      <View style={styles.rowText}>
        <RowName name={item.name} traits={item.traits} />
        <Text style={[styles.store, {color: c.muted}]} numberOfLines={2}>
          {best.store}
          {others > 0 ? `, cheapest of ${others + 1} stores` : ''}
        </Text>
      </View>
      <View style={styles.rowPrice}>
        <Text style={[styles.price, {color: c.ink}]}>
          {formatMoney(rateIn(baseRate(best), unit))}
        </Text>
        <Text style={[styles.store, {color: c.muted}]}>{UNITS[unit].label}</Text>
      </View>
    </Pressable>
  );
};

const RecentRow = ({record, unit, onPress}) => {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({pressed}) => [
        styles.row,
        {borderColor: c.line, backgroundColor: pressed ? c.soft : c.bg},
      ]}>
      <ItemPicture name={record.item} traits={record.traits} />
      <View style={styles.rowText}>
        <RowName name={record.item} traits={record.traits} />
        <Text style={[styles.store, {color: c.muted}]}>
          {record.store}, {formatDate(record.date).replace('Today', 'today')}
        </Text>
      </View>
      <View style={styles.rowPrice}>
        <Text style={[styles.price, {color: c.ink}]}>
          {formatMoney(rateIn(baseRate(record), unit))}
        </Text>
        <Text style={[styles.store, {color: record.sale ? c.good : c.muted}]}>
          {UNITS[unit].label}
          {record.sale ? ', on sale' : ''}
        </Text>
      </View>
    </Pressable>
  );
};

const SaleRow = ({item, unit, onPress}) => {
  const c = useColors();
  const latest = item.sales[0].record;
  const lowest = item.sales.find(sale => sale.record === lowestSale(item.records));
  const count = item.sales.length;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({pressed}) => [
        styles.row,
        {borderColor: c.line, backgroundColor: pressed ? c.soft : c.bg},
      ]}>
      <ItemPicture name={item.name} traits={item.traits} />
      <View style={styles.rowText}>
        <RowName name={item.name} traits={item.traits} />
        <Text style={[styles.store, {color: c.muted}]}>
          {count === 1 ? '1 sale' : `${count} sales`}, last at {latest.store}{' '}
          {formatDate(latest.date).replace('Today', 'today')}
        </Text>
      </View>
      <View style={styles.rowPrice}>
        <Text style={[styles.price, {color: c.ink}]}>
          {formatMoney(rateIn(baseRate(lowest.record), unit))}
        </Text>
        <Text style={[styles.store, {color: lowest.off ? c.good : c.muted}]}>
          {UNITS[unit].label}
          {lowest.off ? `, ${lowest.off}% off` : ''}
        </Text>
      </View>
    </Pressable>
  );
};

const RECENT_COUNT = 20;
const VIEWS = [
  {value: 'recent', label: 'Recent'},
  {value: 'items', label: 'Items'},
  {value: 'sales', label: 'Sales'},
];

const emptyText = (search, view, hasItems) => {
  if (search) {
    return `Nothing recorded for “${search}” yet.`;
  }
  return view === 'sales' && hasItems
    ? 'No sales yet. Turn on “On sale” when you record a price, and you’ll see how low each item goes and where.'
    : 'Record a price when you see one on the shelf. Next time you spot the same thing somewhere else, you’ll know if it’s a good deal.';
};

const HomeScreen = ({prices, view, onView, unitFor, onOpen, onQuickPick, onAdd, onSettings}) => {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const items = useMemo(() => groupItems(prices), [prices]);
  const picks = useMemo(() => quickPicks(prices), [prices]);
  const search = query.trim().toLowerCase();
  const matching = items.filter(item =>
    search
      .split(/\s+/)
      .every(word => fullName({item: item.name, traits: item.traits}).toLowerCase().includes(word)),
  );
  const shown =
    view === 'sales'
      ? matching
          .filter(item => item.sales.length > 0)
          .sort((a, b) => b.sales[0].record.date.localeCompare(a.sales[0].record.date))
      : matching;
  const Row = view === 'sales' ? SaleRow : ItemRow;
  const recent = matching
    .flatMap(item => item.records.map(record => ({key: record.id, item, record})))
    .sort((a, b) => b.record.date.localeCompare(a.record.date))
    .slice(0, RECENT_COUNT);

  return (
    <View style={[styles.screen, {paddingTop: insets.top, backgroundColor: c.bg}]}>
      <FlatList
        data={view === 'recent' ? recent : shown}
        keyExtractor={item => item.key}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.top}>
            <View style={styles.titleRow}>
              <Text style={[styles.title, {color: c.ink}]}>Price Check</Text>
              <Pressable
                onPress={onSettings}
                accessibilityRole="button"
                accessibilityLabel="Settings"
                style={styles.settings}>
                <Svg width={26} height={26} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M4 7h9M19 7h1M4 17h1M11 17h9"
                    stroke={c.ink}
                    strokeWidth={2.2}
                    strokeLinecap="round"
                  />
                  <Circle cx={16} cy={7} r={2.8} stroke={c.ink} strokeWidth={2.2} />
                  <Circle cx={8} cy={17} r={2.8} stroke={c.ink} strokeWidth={2.2} />
                </Svg>
              </Pressable>
            </View>
            {items.length > 0 && (
              <Field placeholder="Find an item" value={query} onChangeText={setQuery} />
            )}
            {search === '' && (
              <View style={styles.quick}>
                <Text style={[styles.heading, {color: c.ink}]}>What are you looking at?</Text>
                <ItemGrid names={picks} onPick={onQuickPick} />
              </View>
            )}
            {items.length > 0 && <Segmented options={VIEWS} value={view} onChange={onView} />}
          </View>
        }
        renderItem={({item: row}) =>
          view === 'recent' ? (
            <RecentRow
              record={row.record}
              unit={unitFor(row.item)}
              onPress={() => onOpen(row.item)}
            />
          ) : (
            <Row item={row} unit={unitFor(row)} onPress={() => onOpen(row)} />
          )
        }
        ListEmptyComponent={
          <Text style={[styles.empty, {color: c.muted}]}>
            {emptyText(query.trim(), view, items.length > 0)}
          </Text>
        }
      />
      <View style={[styles.bottom, {paddingBottom: insets.bottom + 12, borderColor: c.line}]}>
        <PrimaryButton
          text="Check something else"
          onPress={() => onAdd(matching.length ? '' : query.trim())}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {flex: 1},
  list: {paddingHorizontal: 20, paddingBottom: 16},
  top: {paddingTop: 20, paddingBottom: 8, gap: 16},
  quick: {gap: 10},
  heading: {fontSize: 18, fontWeight: '700'},
  titleRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  settings: {
    width: 48,
    height: 48,
    marginRight: -11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {...PRICE_FONT, fontSize: 38},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 76,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  rowText: {flex: 1, marginLeft: 14, marginRight: 16},
  name: {fontSize: 18, fontWeight: '600'},
  traits: {fontSize: 15, fontWeight: '500', marginTop: 1},
  store: {fontSize: 14, marginTop: 2},
  rowPrice: {alignItems: 'flex-end'},
  price: {...PRICE_FONT, fontSize: 26},
  empty: {fontSize: 17, lineHeight: 25, paddingVertical: 16},
  bottom: {paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1},
});

export default HomeScreen;
