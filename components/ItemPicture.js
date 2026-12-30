import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import Svg, {Path} from 'react-native-svg';
import ART from '../data/art';
import {findInCatalog} from '../data/catalog';
import {PRICE_FONT, useColors} from '../theme';

/** The line icon for an item, or its first letter if there isn't one. */
const ItemPicture = ({name, size = 40}) => {
  const c = useColors();
  const known = findInCatalog(name);
  if (!known) {
    return (
      <View style={[styles.letterBox, {width: size, height: size}]}>
        <Text style={[styles.letter, {color: c.ink, fontSize: size * 0.7}]}>
          {name.trim().charAt(0).toUpperCase()}
        </Text>
      </View>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d={ART[known.art]}
        stroke={c.ink}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
};

const styles = StyleSheet.create({
  letterBox: {alignItems: 'center', justifyContent: 'center'},
  letter: PRICE_FONT,
});

export default ItemPicture;
