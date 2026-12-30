import React, {useContext} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import Svg, {Path} from 'react-native-svg';
import {PRICE_FONT, useColors} from '../theme';
import {drawingOf, IconContext, iconFor} from '../utils/icons';
import {nameKey} from '../utils/prices';

/** The line icon for an item, or its first letter if there isn't one. `icon` shows that drawing. */
const ItemPicture = ({name, traits, icon, size = 40}) => {
  const c = useColors();
  const chosen = useContext(IconContext).get(nameKey(name));
  const art = icon || iconFor(name, traits, chosen);
  if (!art) {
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
        d={drawingOf(art)}
        stroke={c.ink}
        strokeWidth={1.1}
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
