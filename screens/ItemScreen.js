import React from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import ItemPicture from '../components/ItemPicture';
import PriceHistory from '../components/PriceHistory';
import PriceTag from '../components/PriceTag';
import {Chips, Header, PrimaryButton} from '../components/ui';
import {PRICE_FONT, useColors} from '../theme';
import {priceStats} from '../utils/history';
import {formatDate} from '../utils/prices';
import {baseRate, formatMoney, rateIn, UNITS, unitsFor} from '../utils/units';

const PriceRow = ({record, unit, best, onPress}) => {
  const c = useColors();
  const rate = baseRate(record);
  const percent = Math.round((rate / baseRate(best) - 1) * 100);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint="Edit this price"
      style={({pressed}) => [
        styles.row,
        {borderColor: c.line, backgroundColor: pressed ? c.soft : c.bg},
      ]}>
      <View style={styles.rowText}>
        <Text style={[styles.store, {color: c.ink}]}>{record.store}</Text>
        <Text style={[styles.detail, {color: c.muted}]}>{formatDate(record.date)}</Text>
      </View>
      <View style={styles.rowPrice}>
        <Text style={[styles.price, {color: c.ink}]}>{formatMoney(rateIn(rate, unit))}</Text>
        {percent > 0 && <Text style={[styles.detail, {color: c.bad}]}>{percent}% more</Text>}
      </View>
    </Pressable>
  );
};

const Stat = ({label, rate, unit, detail}) => {
  const c = useColors();
  return (
    <View style={styles.stat}>
      <Text style={[styles.detail, {color: c.muted}]}>{label}</Text>
      <Text style={[styles.price, {color: c.ink}]}>{formatMoney(rateIn(rate, unit))}</Text>
      <Text style={[styles.detail, {color: c.muted}]}>{detail}</Text>
    </View>
  );
};

/** An item's profile: today's cheapest store, how prices have moved, and every record. */
const ItemScreen = ({item, unit, onUnit, onBack, onAdd, onEdit}) => {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const units = unitsFor(item.dimension, 'rate');
  const best = item.stores[0];
  const stats = priceStats(item.records);
  const older = item.records.filter(record => !item.stores.includes(record));

  return (
    <View style={[styles.screen, {paddingTop: insets.top, backgroundColor: c.bg}]}>
      <Header title="" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.profile}>
          <ItemPicture name={item.name} size={64} />
          <Text style={[styles.name, {color: c.ink}]}>{item.name}</Text>
        </View>
        <PriceTag
          title={best.store}
          rate={baseRate(best)}
          unit={unit}
          otherUnits={units.filter(id => id !== unit)}
          footer={`Cheapest, recorded ${formatDate(best.date).replace('Today', 'today')}`}
        />
        <Chips
          options={units.map(id => ({value: id, label: UNITS[id].label}))}
          value={unit}
          onChange={onUnit}
          style={styles.units}
        />
        <Text style={[styles.section, {color: c.ink}]}>Price over time</Text>
        <PriceHistory records={item.records} unit={unit} />
        {item.records.length > 1 && (
          <View style={styles.stats}>
            <Stat
              label="Lowest"
              rate={baseRate(stats.lowest)}
              unit={unit}
              detail={`${stats.lowest.store}, ${formatDate(stats.lowest.date)}`}
            />
            <Stat
              label="Average"
              rate={stats.average}
              unit={unit}
              detail={`${item.records.length} prices`}
            />
            <Stat
              label="Highest"
              rate={baseRate(stats.highest)}
              unit={unit}
              detail={`${stats.highest.store}, ${formatDate(stats.highest.date)}`}
            />
          </View>
        )}
        <Text style={[styles.section, {color: c.ink}]}>Latest at each store</Text>
        {item.stores.map(record => (
          <PriceRow
            key={record.id}
            record={record}
            unit={unit}
            best={best}
            onPress={() => onEdit(record)}
          />
        ))}
        {older.length > 0 && (
          <>
            <Text style={[styles.section, {color: c.ink}]}>Older prices</Text>
            {older.map(record => (
              <PriceRow
                key={record.id}
                record={record}
                unit={unit}
                best={best}
                onPress={() => onEdit(record)}
              />
            ))}
          </>
        )}
      </ScrollView>
      <View style={[styles.bottom, {paddingBottom: insets.bottom + 12, borderColor: c.line}]}>
        <PrimaryButton text="Check a price" onPress={onAdd} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {flex: 1},
  content: {paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24},
  profile: {flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 20},
  name: {...PRICE_FONT, flex: 1, fontSize: 30, lineHeight: 36},
  units: {marginTop: 16, marginBottom: 8},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 72,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  rowText: {flex: 1, marginRight: 16},
  store: {fontSize: 17, fontWeight: '600'},
  detail: {fontSize: 14, marginTop: 2},
  rowPrice: {alignItems: 'flex-end'},
  price: {...PRICE_FONT, fontSize: 24},
  stats: {flexDirection: 'row', gap: 14, marginTop: 20},
  stat: {flex: 1},
  section: {fontSize: 18, fontWeight: '700', marginTop: 28, marginBottom: 4},
  bottom: {paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1},
});

export default ItemScreen;
