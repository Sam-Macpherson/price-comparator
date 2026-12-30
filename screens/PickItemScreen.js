import React, {useState} from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import ItemPicture from '../components/ItemPicture';
import {Field, Header, PrimaryButton} from '../components/ui';
import {CATALOG, findInCatalog} from '../data/catalog';
import {useColors} from '../theme';
import {sameName} from '../utils/prices';

const COLUMNS = 4;
const GAP = 10;
const MARGIN = 20;

/** Menu of pictured ingredients and names used before. Anything else can be typed. */
const PickItemScreen = ({names, initialQuery = '', onPick, onBack}) => {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const {width} = useWindowDimensions();
  const [query, setQuery] = useState(initialQuery);
  const size = Math.floor((width - MARGIN * 2 - GAP * (COLUMNS - 1)) / COLUMNS);

  const words = query.trim().toLowerCase().split(/\s+/);
  const matches = name => words.every(word => name.toLowerCase().includes(word));
  // While searching, Recents leaves out anything that's in the menu below.
  const own = query.trim() ? names.filter(name => !findInCatalog(name)) : names.slice(0, 8);
  const sections = [
    {title: 'Recents', names: own},
    ...CATALOG.map(({title, items}) => ({title, names: items.map(item => item.name)})),
  ]
    .map(section => ({...section, names: section.names.filter(matches)}))
    .filter(section => section.names.length > 0);
  const typed = query.trim();
  const isNew = typed !== '' && !findInCatalog(typed) && !names.some(n => sameName(n, typed));

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[styles.screen, {paddingTop: insets.top, backgroundColor: c.bg}]}>
      <Header title="What is it?" onBack={onBack} />
      <View style={styles.search}>
        <Field
          placeholder="Search or type a new item"
          value={query}
          onChangeText={setQuery}
          autoCapitalize="sentences"
        />
      </View>
      <ScrollView
        style={styles.screen}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}>
        {sections.map(section => (
          <View key={section.title}>
            <Text style={[styles.section, {color: c.ink}]}>{section.title}</Text>
            <View style={styles.grid}>
              {section.names.map(name => (
                <Pressable
                  key={name}
                  onPress={() => onPick(name)}
                  accessibilityRole="button"
                  accessibilityLabel={name}
                  style={({pressed}) => [{width: size}, pressed && styles.pressed]}>
                  <View style={[styles.card, {height: size * 0.75, borderColor: c.line}]}>
                    <ItemPicture name={name} size={size * 0.48} />
                  </View>
                  <Text style={[styles.name, {color: c.ink}]}>{name}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ))}
        {sections.length === 0 && (
          <Text style={[styles.empty, {color: c.muted}]}>
            No match, but you can add “{typed}” as a new item.
          </Text>
        )}
      </ScrollView>
      {isNew && (
        <View style={[styles.bottom, {paddingBottom: insets.bottom + 12, borderColor: c.line}]}>
          <PrimaryButton text={`Use “${typed}”`} onPress={() => onPick(typed)} />
        </View>
      )}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  screen: {flex: 1},
  search: {paddingHorizontal: MARGIN, paddingBottom: 8},
  content: {paddingHorizontal: MARGIN, paddingBottom: 40},
  section: {fontSize: 18, fontWeight: '700', marginTop: 16, marginBottom: 10},
  grid: {flexDirection: 'row', flexWrap: 'wrap', columnGap: GAP, rowGap: 12},
  pressed: {opacity: 0.6},
  card: {borderWidth: 1.5, borderRadius: 16, alignItems: 'center', justifyContent: 'center'},
  name: {fontSize: 13, lineHeight: 16, fontWeight: '500', marginTop: 5},
  empty: {fontSize: 16, lineHeight: 23, paddingVertical: 16},
  bottom: {paddingHorizontal: MARGIN, paddingTop: 12, borderTopWidth: 1},
});

export default PickItemScreen;
