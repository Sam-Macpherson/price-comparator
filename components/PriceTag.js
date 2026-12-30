import React, {useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import Svg, {Circle, Path} from 'react-native-svg';
import {PRICE_FONT, useColors} from '../theme';
import {formatMoney, rateIn, UNITS} from '../utils/units';

// Room around the tag for the string, which loops out past its top and left edges.
const LEFT = 16;
const TOP = 22;
const HOLE_X = 26;

/** A tag with its left corners cut off, shrunk evenly by `inset`. */
const tagPath = (width, height, inset) => {
  const right = width - inset;
  const bottom = height - inset;
  const cut = 32;
  return (
    `M${cut + inset * 0.4} ${inset}H${right - 14}Q${right} ${inset} ${right} ${inset + 14}` +
    `V${bottom - 14}Q${right} ${bottom} ${right - 14} ${bottom}H${cut + inset * 0.4}` +
    `L${inset + 4} ${bottom - cut}Q${inset} ${bottom - cut - 5} ${inset} ${bottom - cut - 11}` +
    `V${inset + cut + 11}Q${inset} ${inset + cut + 5} ${inset + 4} ${inset + cut}Z`
  );
};

const stringPath = middle =>
  `M${HOLE_X} ${middle}C4 ${middle - 18} -14 34 -6 4C-2 -12 14 -20 22 -12` +
  `C32 -2 6 ${middle - 40} ${HOLE_X} ${middle}`;

/** The shelf tag: one rate printed large, with the same rate in other units beneath it. */
const PriceTag = ({title, rate, unit, otherUnits, footer}) => {
  const c = useColors();
  const [{width, height}, setSize] = useState({width: 0, height: 0});
  return (
    <View style={styles.tag} onLayout={e => setSize(e.nativeEvent.layout)}>
      {width > 0 && (
        <Svg
          pointerEvents="none"
          style={styles.drawing}
          width={width + LEFT}
          height={height + TOP}
          viewBox={`${-LEFT} ${-TOP} ${width + LEFT} ${height + TOP}`}
          fill="none">
          <Path d={tagPath(width, height, 0)} fill={c.tag} />
          <Path d={tagPath(width, height, 7)} stroke={c.tagLine} strokeWidth={1.5} />
          <Circle
            cx={HOLE_X}
            cy={height / 2}
            r={8}
            fill={c.bg}
            stroke={c.tagLine}
            strokeWidth={2.5}
          />
          <Path
            d={stringPath(height / 2)}
            stroke={c.string}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
        </Svg>
      )}
      <Text style={[styles.title, {color: c.onOrange}]} numberOfLines={1}>
        {title}
      </Text>
      <Text style={[styles.price, {color: c.onOrange}]} numberOfLines={1} adjustsFontSizeToFit>
        {formatMoney(rateIn(rate, unit))}
        <Text style={styles.unit}>{unit === 'each' ? ' each' : ` / ${UNITS[unit].label}`}</Text>
      </Text>
      <View style={[styles.rule, {borderColor: c.tagLine}]} />
      <View style={styles.others}>
        {otherUnits.map(other => (
          <View key={other}>
            <Text style={[styles.otherPrice, {color: c.onOrange}]}>
              {formatMoney(rateIn(rate, other))}
            </Text>
            <Text style={[styles.otherUnit, {color: c.onOrange}]}>{UNITS[other].label}</Text>
          </View>
        ))}
      </View>
      {footer && <Text style={[styles.footer, {color: c.onOrange}]}>{footer}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  tag: {marginTop: TOP - 6, paddingVertical: 20, paddingLeft: 56, paddingRight: 22},
  drawing: {position: 'absolute', left: -LEFT, top: -TOP},
  title: {fontSize: 16, fontWeight: '700'},
  price: {...PRICE_FONT, fontSize: 52, lineHeight: 60, marginTop: 2},
  unit: {fontSize: 22},
  rule: {borderTopWidth: 1.5, borderStyle: 'dashed', marginVertical: 8},
  others: {flexDirection: 'row', flexWrap: 'wrap', columnGap: 22, rowGap: 8},
  otherPrice: {...PRICE_FONT, fontSize: 20},
  otherUnit: {fontSize: 13, fontWeight: '500'},
  footer: {fontSize: 14, fontWeight: '500', marginTop: 10},
});

export default PriceTag;
