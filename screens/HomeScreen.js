import React, {useMemo, useState} from 'react';
import {FlatList, Pressable, StyleSheet, Text, View} from 'react-native';
import Svg, {Circle, Path} from 'react-native-svg';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import ItemPicture from '../components/ItemPicture';
import {Field, PrimaryButton} from '../components/ui';
import {PRICE_FONT, useColors} from '../theme';
import {groupItems} from '../utils/prices';
import {baseRate, formatMoney, rateIn, UNITS} from '../utils/units';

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
      <ItemPicture name={item.name} />
      <View style={styles.rowText}>
        <Text style={[styles.name, {color: c.ink}]} numberOfLines={2}>
          {item.name}
        </Text>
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

const HomeScreen = ({prices, unitFor, onOpen, onAdd, onSettings}) => {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const items = useMemo(() => groupItems(prices), [prices]);
  const search = query.trim().toLowerCase();
  const shown = items.filter(item => item.name.toLowerCase().includes(search));

  return (
    <View style={[styles.screen, {paddingTop: insets.top, backgroundColor: c.bg}]}>
      <FlatList
        data={shown}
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
          </View>
        }
        renderItem={({item}) => (
          <ItemRow item={item} unit={unitFor(item)} onPress={() => onOpen(item)} />
        )}
        ListEmptyComponent={
          <Text style={[styles.empty, {color: c.muted}]}>
            {search
              ? `Nothing recorded for “${query.trim()}” yet.`
              : 'Record a price when you see one on the shelf. Next time you spot the same thing somewhere else, you’ll know if it’s a good deal.'}
          </Text>
        }
      />
      <View style={[styles.bottom, {paddingBottom: insets.bottom + 12, borderColor: c.line}]}>
        <PrimaryButton
          text="Check a price"
          onPress={() => onAdd(shown.length ? '' : query.trim())}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {flex: 1},
  list: {paddingHorizontal: 20, paddingBottom: 16},
  top: {paddingTop: 20, paddingBottom: 8, gap: 16},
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
  store: {fontSize: 14, marginTop: 2},
  rowPrice: {alignItems: 'flex-end'},
  price: {...PRICE_FONT, fontSize: 26},
  empty: {fontSize: 17, lineHeight: 25, paddingVertical: 16},
  bottom: {paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1},
});

export default HomeScreen;
