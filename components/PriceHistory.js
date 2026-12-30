import React, {useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import Svg, {Circle, Line, Path, Text as SvgText} from 'react-native-svg';
import {PRICE_FONT, useColors} from '../theme';
import {changeAt, niceTicks, storeSeries} from '../utils/history';
import {formatDate} from '../utils/prices';
import {formatMoney, formatRate, UNITS} from '../utils/units';

const HEIGHT = 220;
const PAD = {top: 12, right: 12, bottom: 28, left: 56};

const changeText = (change, sale) => {
  if (sale) {
    return 'on sale';
  }
  if (change === null) {
    return 'first price here';
  }
  if (change === 0) {
    return 'no change';
  }
  return `${change > 0 ? 'up' : 'down'} ${Math.abs(change)}% since last time`;
};

/**
 * Price over time with a line per store. Sales are hollow dots off the line, which follows regular
 * prices. Touch or drag to read a recorded price.
 */
const PriceHistory = ({records, unit}) => {
  const c = useColors();
  const [width, setWidth] = useState(0);
  const [selectedId, setSelectedId] = useState(null);

  // Stores past the last color share the muted one, and are still named in the readout.
  const series = storeSeries(records).map((line, i) => ({...line, color: c.lines[i] || c.muted}));
  const points = series.flatMap(line => line.points.map(point => ({...point, line})));
  const times = points.map(p => p.time);
  const start = Math.min(...times);
  const end = Math.max(...times);
  const days = new Set(times.map(t => new Date(t).toDateString()));
  if (days.size < 2) {
    return (
      <Text style={[styles.empty, {color: c.muted}]}>
        The price trend will show up here once you’ve recorded this on two different days.
      </Text>
    );
  }

  const hasSales = records.some(record => record.sale);
  const base = UNITS[unit].base;
  const values = points.map(p => p.rate * base);
  const ticks = niceTicks(Math.min(...values), Math.max(...values));
  const low = ticks[0];
  const high = ticks[ticks.length - 1];
  const plotWidth = Math.max(0, width - PAD.left - PAD.right);
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const x = t => PAD.left + ((t - start) / (end - start)) * plotWidth;
  const y = value => PAD.top + (1 - (value - low) / (high - low)) * plotHeight;
  const newest = points.reduce((a, b) => (b.time > a.time ? b : a));
  const selected = points.find(p => p.id === selectedId) || newest;

  const select = ({nativeEvent: {locationX, locationY}}) => {
    // Mostly horizontal, so dragging steps through dates; height settles prices on the same day.
    const distance = p =>
      Math.abs(x(p.time) - locationX) + Math.abs(y(p.rate * base) - locationY) * 0.2;
    setSelectedId(points.reduce((a, b) => (distance(b) < distance(a) ? b : a)).id);
  };

  return (
    <View>
      <View style={styles.readout} accessibilityLiveRegion="polite">
        <View style={[styles.swatch, {backgroundColor: selected.line.color}]} />
        <View style={styles.readoutText}>
          <Text style={[styles.readoutPrice, {color: c.ink}]}>
            {formatRate(selected.rate, unit)}
          </Text>
          <Text style={[styles.detail, {color: c.muted}]}>
            {selected.line.store}, {formatDate(selected.record.date)},{' '}
            {changeText(changeAt(selected.line, selected.id), selected.record.sale)}
          </Text>
        </View>
      </View>
      <View
        style={styles.chart}
        accessible
        accessibilityLabel="Price over time chart. Every price is also listed below."
        onLayout={e => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderGrant={select}
        onResponderMove={select}
        onResponderTerminationRequest={() => true}>
        {width > 0 && (
          <Svg width={width} height={HEIGHT} pointerEvents="none">
            {ticks.map(tick => (
              <React.Fragment key={tick}>
                <Line
                  x1={PAD.left}
                  x2={width - PAD.right}
                  y1={y(tick)}
                  y2={y(tick)}
                  stroke={c.line}
                  strokeWidth={1}
                />
                <SvgText
                  x={PAD.left - 8}
                  y={y(tick) + 4}
                  fontSize={12}
                  fill={c.muted}
                  textAnchor="end">
                  {formatMoney(tick)}
                </SvgText>
              </React.Fragment>
            ))}
            <SvgText x={PAD.left} y={HEIGHT - 6} fontSize={12} fill={c.muted}>
              {formatDate(new Date(start).toISOString())}
            </SvgText>
            <SvgText
              x={width - PAD.right}
              y={HEIGHT - 6}
              fontSize={12}
              fill={c.muted}
              textAnchor="end">
              {formatDate(new Date(end).toISOString())}
            </SvgText>
            <Line
              x1={x(selected.time)}
              x2={x(selected.time)}
              y1={PAD.top}
              y2={PAD.top + plotHeight}
              stroke={c.muted}
              strokeWidth={1}
            />
            {series.map(line => (
              <Path
                key={line.store}
                d={line.points
                  .filter(p => !p.record.sale)
                  .map(
                    (p, i) =>
                      `${i ? 'L' : 'M'}${x(p.time).toFixed(1)},${y(p.rate * base).toFixed(1)}`,
                  )
                  .join('')}
                fill="none"
                stroke={line.color}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}
            {[...points.filter(p => p.id !== selected.id), selected].map(p => (
              <Circle
                key={p.id}
                cx={x(p.time)}
                cy={y(p.rate * base)}
                r={p.id === selected.id ? 7 : 4.5}
                fill={p.record.sale ? c.bg : p.line.color}
                stroke={p.record.sale ? p.line.color : c.bg}
                strokeWidth={2}
              />
            ))}
          </Svg>
        )}
      </View>
      {(series.length > 1 || hasSales) && (
        <View style={styles.legend}>
          {series.map(line => (
            <View key={line.store} style={styles.legendItem}>
              <View style={[styles.legendDot, {backgroundColor: line.color}]} />
              <Text style={[styles.detail, {color: c.ink}]}>{line.store}</Text>
            </View>
          ))}
          {hasSales && (
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, styles.legendSale, {borderColor: c.ink}]} />
              <Text style={[styles.detail, {color: c.ink}]}>On sale</Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  empty: {fontSize: 16, lineHeight: 23, paddingVertical: 8},
  readout: {flexDirection: 'row', alignItems: 'center', marginVertical: 8},
  swatch: {width: 5, height: 40, borderRadius: 3, marginRight: 12},
  readoutText: {flex: 1},
  readoutPrice: {...PRICE_FONT, fontSize: 24},
  detail: {fontSize: 14},
  chart: {height: HEIGHT},
  legend: {flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 6, marginTop: 8},
  legendItem: {flexDirection: 'row', alignItems: 'center'},
  legendSale: {borderWidth: 2},
  legendDot: {width: 10, height: 10, borderRadius: 5, marginRight: 7},
});

export default PriceHistory;
