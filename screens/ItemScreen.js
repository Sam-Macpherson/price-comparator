import React from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import ItemPicture from '../components/ItemPicture';
import PriceHistory from '../components/PriceHistory';
import PriceTag from '../components/PriceTag';
import {Chips, Header, PrimaryButton, TextButton} from '../components/ui';
import {findInCatalog} from '../data/catalog';
import {PRICE_FONT, useColors} from '../theme';
import {priceStats} from '../utils/history';
import {daysBetweenSales, formatDate, lowestSale} from '../utils/prices';
import {baseRate, formatMoney, formatRate, rateIn, UNITS, unitsFor} from '../utils/units';

const PriceRow = ({record, unit, best, sale, onPress}) => {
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
        <Text style={[styles.detail, {color: c.muted}]}>
          {formatDate(record.date)}
          {record.sale && !sale ? ', only seen on sale' : ''}
        </Text>
      </View>
      <View style={styles.rowPrice}>
        <Text style={[styles.price, {color: c.ink}]}>{formatMoney(rateIn(rate, unit))}</Text>
        {sale && sale.off !== null && (
          <Text style={[styles.detail, {color: c.good}]}>{sale.off}% off usual</Text>
        )}
        {!sale && percent > 0 && (
          <Text style={[styles.detail, {color: c.bad}]}>{percent}% more</Text>
        )}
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

const KindRow = ({kind, unit, selected, onPress}) => {
  const c = useColors();
  const best = kind.stores[0];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{selected}}
      style={[
        styles.kind,
        {borderColor: selected ? c.ink : c.line, backgroundColor: selected ? c.soft : c.bg},
      ]}>
      <View style={styles.rowText}>
        <Text style={[styles.store, {color: c.ink}]}>{kind.traits.join(', ') || 'Plain'}</Text>
        <Text style={[styles.detail, {color: c.muted}]}>
          {best.store}
          {best.sale ? ', on sale' : ''}
        </Text>
      </View>
      <Text style={[styles.price, {color: c.ink}]}>
        {formatMoney(rateIn(baseRate(best), unit))}
      </Text>
    </Pressable>
  );
};

/**
 * An item's profile: each kind recorded, then for the chosen one today's cheapest store, how prices have
 * moved, and every record.
 */
const ItemScreen = ({item, kinds, onKind, unit, onUnit, onBack, onAdd, onEdit, onIcon}) => {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const units = unitsFor(item.dimension, 'rate');
  const best = item.stores[0];
  const stats = priceStats(item.records);
  const older = item.records.filter(record => !record.sale && !item.stores.includes(record));
  const cheapestSale = lowestSale(item.records);
  const gap = daysBetweenSales(item.records);

  return (
    <View style={[styles.screen, {paddingTop: insets.top, backgroundColor: c.bg}]}>
      <Header
        title=""
        onBack={onBack}
        action={
          !findInCatalog(item.name) && (
            <TextButton text="Change icon" onPress={onIcon} color={c.muted} />
          )
        }
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.profile}>
          <ItemPicture name={item.name} traits={item.traits} size={64} />
          <View style={styles.names}>
            <Text style={[styles.name, {color: c.ink}]}>{item.name}</Text>
            {item.traits.length > 0 && (
              <Text style={[styles.traits, {color: c.ink}]}>{item.traits.join(', ')}</Text>
            )}
          </View>
        </View>
        {kinds.length > 1 && (
          <View style={styles.kinds}>
            {[...kinds]
              .sort((a, b) => baseRate(a.stores[0]) - baseRate(b.stores[0]))
              .map(kind => (
                <KindRow
                  key={kind.key}
                  kind={kind}
                  unit={unit}
                  selected={kind.key === item.key}
                  onPress={() => onKind(kind)}
                />
              ))}
          </View>
        )}
        <PriceTag
          title={best.store}
          rate={baseRate(best)}
          unit={unit}
          otherUnits={units.filter(id => id !== unit)}
          footer={`${best.sale ? 'Sale price' : 'Usually cheapest'}, recorded ${formatDate(
            best.date,
          ).replace('Today', 'today')}`}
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
              detail={`${stats.lowest.store}, ${formatDate(stats.lowest.date)}${
                stats.lowest.sale ? ', on sale' : ''
              }`}
            />
            <Stat
              label="Average"
              rate={stats.average}
              unit={unit}
              detail={
                stats.averageCount === item.records.length
                  ? `${stats.averageCount} prices`
                  : `${stats.averageCount} regular`
              }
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
        {item.sales.length > 0 && (
          <>
            <Text style={[styles.section, {color: c.ink}]}>Sale history</Text>
            <Text style={[styles.summary, {color: c.muted}]}>
              Lowest was {formatRate(baseRate(cheapestSale), unit)} at {cheapestSale.store}.
              {gap !== null && ` On sale about every ${gap === 1 ? 'day' : `${gap} days`}.`}
            </Text>
            {item.sales.map(sale => (
              <PriceRow
                key={sale.record.id}
                record={sale.record}
                unit={unit}
                best={best}
                sale={sale}
                onPress={() => onEdit(sale.record)}
              />
            ))}
          </>
        )}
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
  names: {flex: 1},
  name: {...PRICE_FONT, fontSize: 30, lineHeight: 36},
  traits: {fontSize: 17, fontWeight: '500', marginTop: 2},
  kinds: {gap: 8, marginBottom: 24},
  kind: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 60,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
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
  summary: {fontSize: 16, lineHeight: 23, marginBottom: 4},
  stats: {flexDirection: 'row', gap: 14, marginTop: 20},
  stat: {flex: 1},
  section: {fontSize: 18, fontWeight: '700', marginTop: 28, marginBottom: 4},
  bottom: {paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1},
});

export default ItemScreen;
