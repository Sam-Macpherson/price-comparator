import React from 'react';
import {Pressable, StyleSheet, Text, useWindowDimensions, View} from 'react-native';
import {useColors} from '../theme';
import ItemPicture from './ItemPicture';

const COLUMNS = 4;
const GAP = 10;
const LINE = 16;
const SCREEN_MARGIN = 20;

const ItemCard = ({name, size, onPress}) => {
  const c = useColors();
  const {fontScale} = useWindowDimensions();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={name}
      style={({pressed}) => [
        styles.card,
        {width: size, borderColor: c.line, backgroundColor: pressed ? c.soft : c.bg},
      ]}>
      <ItemPicture name={name} size={size * 0.5} />
      <View style={[styles.label, {height: LINE * 2 * fontScale + 4}]}>
        <Text
          style={[styles.name, {color: c.ink}]}
          numberOfLines={name.includes(' ') ? 2 : 1}
          adjustsFontSizeToFit>
          {name}
        </Text>
      </View>
    </Pressable>
  );
};

/** Pictured items to tap, four across. */
const ItemGrid = ({names, onPick}) => {
  const {width} = useWindowDimensions();
  const size = Math.floor((width - SCREEN_MARGIN * 2 - GAP * (COLUMNS - 1)) / COLUMNS);
  return (
    <View style={styles.grid}>
      {names.map(name => (
        <ItemCard key={name} name={name} size={size} onPress={() => onPick(name)} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: GAP},
  card: {
    borderWidth: 1.5,
    borderRadius: 16,
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  // Always two lines tall, so pictures line up across a row.
  label: {marginTop: 4, paddingHorizontal: 2, justifyContent: 'center'},
  name: {fontSize: 13, lineHeight: LINE, fontWeight: '500', textAlign: 'center'},
});

export default ItemGrid;
