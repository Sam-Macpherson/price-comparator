import React, {forwardRef, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import Svg, {Path} from 'react-native-svg';
import {PRICE_FONT, useColors} from '../theme';
import {formatMoney, rateIn, UNITS} from '../utils/units';

const PrimaryButton = ({text, onPress, disabled}) => {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{disabled: !!disabled}}
      style={({pressed}) => [
        styles.primary,
        {backgroundColor: disabled ? c.soft : pressed ? c.orangePressed : c.orange},
      ]}>
      <Text style={[styles.primaryText, {color: disabled ? c.muted : c.onOrange}]}>{text}</Text>
    </Pressable>
  );
};

const SecondaryButton = ({text, onPress}) => {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({pressed}) => [styles.primary, {backgroundColor: pressed ? c.line : c.soft}]}>
      <Text style={[styles.primaryText, {color: c.ink}]}>{text}</Text>
    </Pressable>
  );
};

const TextButton = ({text, onPress, color}) => {
  const c = useColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={styles.textButton}>
      {({pressed}) => (
        <Text style={[styles.textButtonText, {color: color || c.ink, opacity: pressed ? 0.5 : 1}]}>
          {text}
        </Text>
      )}
    </Pressable>
  );
};

const Header = ({title, onBack, action}) => {
  const c = useColors();
  return (
    <View style={styles.header}>
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Back"
        style={styles.back}>
        <Svg width={26} height={26} viewBox="0 0 24 24" fill="none">
          <Path
            d="M19 12H5M11 6l-6 6 6 6"
            stroke={c.ink}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </Pressable>
      <Text style={[styles.headerTitle, {color: c.ink}]} numberOfLines={1}>
        {title}
      </Text>
      {action}
    </View>
  );
};

const Field = forwardRef(({label, prefix, style, inputStyle, ...props}, ref) => {
  const c = useColors();
  const [focused, setFocused] = useState(false);
  return (
    <View style={style}>
      {label && <Text style={[styles.label, {color: c.muted}]}>{label}</Text>}
      <View
        style={[styles.field, {backgroundColor: c.soft, borderColor: focused ? c.orange : c.soft}]}>
        {prefix && <Text style={[styles.input, inputStyle, {color: c.muted}]}>{prefix}</Text>}
        <TextInput
          ref={ref}
          accessibilityLabel={label || props.placeholder}
          placeholderTextColor={c.muted}
          cursorColor={c.orange}
          selectionColor={c.orange}
          {...props}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[styles.input, styles.inputGrow, inputStyle, {color: c.ink}]}
        />
      </View>
    </View>
  );
});

/** Joined full-width switch, for a choice that decides what the controls below it offer. */
const Segmented = ({options, value, onChange}) => {
  const c = useColors();
  return (
    <View style={[styles.segmented, {backgroundColor: c.soft}]}>
      {options.map(option => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            accessibilityState={{selected}}
            style={[styles.segment, selected && {backgroundColor: c.line}]}>
            <Text style={[styles.chipText, {color: selected ? c.ink : c.muted}]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

/** Row of options that scrolls sideways when it doesn't fit. */
const Chips = ({options, value, onChange, style}) => {
  const c = useColors();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={[styles.chipScroll, style]}
      contentContainerStyle={styles.chips}>
      {options.map(option => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="button"
            accessibilityState={{selected}}
            style={[
              styles.chip,
              {borderColor: selected ? c.ink : c.line, backgroundColor: selected ? c.ink : c.bg},
            ]}>
            <Text style={[styles.chipText, {color: selected ? c.bg : c.ink}]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
};

/** The shelf tag: one rate printed large, with the same rate in other units beneath it. */
const PriceTag = ({title, rate, unit, otherUnits, footer}) => {
  const c = useColors();
  return (
    <View style={[styles.tag, {backgroundColor: c.orange}]}>
      <View style={[styles.hole, {backgroundColor: c.bg}]} />
      <Text style={[styles.tagTitle, {color: c.onOrange}]} numberOfLines={1}>
        {title}
      </Text>
      <View style={styles.tagMain}>
        <Text style={[styles.tagPrice, {color: c.onOrange}]} numberOfLines={1} adjustsFontSizeToFit>
          {formatMoney(rateIn(rate, unit))}
          <Text style={styles.tagUnit}>
            {unit === 'each' ? ' each' : ` / ${UNITS[unit].label}`}
          </Text>
        </Text>
      </View>
      <View style={styles.tagOthers}>
        {otherUnits.map(other => (
          <View key={other}>
            <Text style={[styles.otherPrice, {color: c.onOrange}]}>
              {formatMoney(rateIn(rate, other))}
            </Text>
            <Text style={[styles.otherUnit, {color: c.onOrange}]}>{UNITS[other].label}</Text>
          </View>
        ))}
      </View>
      {footer && <Text style={[styles.tagFooter, {color: c.onOrange}]}>{footer}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  primary: {height: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center'},
  primaryText: {fontSize: 18, fontWeight: '700'},
  textButton: {minHeight: 48, justifyContent: 'center', paddingHorizontal: 4},
  textButtonText: {fontSize: 16, fontWeight: '600'},
  header: {flexDirection: 'row', alignItems: 'center', height: 56, paddingHorizontal: 20},
  back: {width: 48, height: 48, marginLeft: -11, alignItems: 'center', justifyContent: 'center'},
  headerTitle: {flex: 1, fontSize: 20, fontWeight: '700', marginLeft: 4},
  label: {fontSize: 14, fontWeight: '600', marginBottom: 6},
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderRadius: 12,
    borderWidth: 2,
    paddingHorizontal: 14,
  },
  input: {fontSize: 18, padding: 0},
  inputGrow: {flex: 1, paddingVertical: 8},
  segmented: {flexDirection: 'row', height: 48, borderRadius: 14, padding: 4},
  segment: {flex: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center'},
  chipScroll: {flexGrow: 0, marginHorizontal: -20},
  chips: {gap: 8, paddingHorizontal: 20},
  chip: {
    minHeight: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  chipText: {fontSize: 15, fontWeight: '600'},
  tag: {
    borderRadius: 18,
    borderTopLeftRadius: 44,
    borderBottomLeftRadius: 44,
    paddingVertical: 18,
    paddingLeft: 56,
    paddingRight: 18,
  },
  hole: {position: 'absolute', left: 20, top: '50%', width: 18, height: 18, borderRadius: 9},
  tagTitle: {fontSize: 16, fontWeight: '700'},
  tagMain: {marginTop: 2},
  tagPrice: {...PRICE_FONT, fontSize: 52, lineHeight: 60},
  tagUnit: {fontSize: 22},
  tagOthers: {flexDirection: 'row', flexWrap: 'wrap', columnGap: 22, rowGap: 8, marginTop: 6},
  otherPrice: {...PRICE_FONT, fontSize: 20},
  otherUnit: {fontSize: 13, fontWeight: '500'},
  tagFooter: {fontSize: 14, fontWeight: '500', marginTop: 10},
});

export {PrimaryButton, SecondaryButton, TextButton, Header, Field, Segmented, Chips, PriceTag};
