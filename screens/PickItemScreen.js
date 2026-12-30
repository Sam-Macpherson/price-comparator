import React, {useState} from 'react';
import {KeyboardAvoidingView, ScrollView, StyleSheet, Text, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import ItemGrid from '../components/ItemGrid';
import {Field, Header, PrimaryButton} from '../components/ui';
import {CATALOG, findInCatalog, matchItem} from '../data/catalog';
import {useColors} from '../theme';
import {moreItems} from '../utils/icons';
import {sameName} from '../utils/prices';

const MARGIN = 20;

/**
 * Menu of pictured ingredients and names used before. Searching also finds the rest of the icon
 * library, and anything else can be typed.
 */
const PickItemScreen = ({names, initialQuery = '', onPick, onNew, onBack}) => {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState(initialQuery);

  // While searching, Recents leaves out anything that's in the menu below.
  const own = query.trim() ? names.filter(name => !findInCatalog(name)) : names.slice(0, 8);
  const sections = [
    {title: 'Recents', names: own},
    ...CATALOG.map(({title, items}) => ({title, names: items.map(item => item.name)})),
  ]
    .map(section => ({...section, names: section.names.filter(name => matchItem(name, query))}))
    .filter(section => section.names.length > 0);
  const typed = query.trim();
  const more = moreItems(typed, names);
  if (more.length > 0) {
    sections.push({title: 'More items', names: more});
  }
  const isNew =
    typed !== '' &&
    !names.some(name => sameName(name, typed)) &&
    !sections.some(section => section.names.some(name => matchItem(name, query)?.exact));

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
            <ItemGrid
              names={section.names}
              onPick={name => onPick(name, matchItem(name, query)?.traits)}
            />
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
          <PrimaryButton text={`Add “${typed}”`} onPress={() => onNew(typed)} />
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
  empty: {fontSize: 16, lineHeight: 23, paddingVertical: 16},
  bottom: {paddingHorizontal: MARGIN, paddingTop: 12, borderTopWidth: 1},
});

export default PickItemScreen;
