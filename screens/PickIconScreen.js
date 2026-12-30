import React, {useMemo, useState} from 'react';
import {KeyboardAvoidingView, SectionList, StyleSheet, Text, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {CARD_COLUMNS, CardRow} from '../components/ItemGrid';
import {Field, Header, TextButton} from '../components/ui';
import {useColors} from '../theme';
import {LIBRARY, suggestIcons} from '../utils/icons';

const inRows = icons =>
  Array.from({length: Math.ceil(icons.length / CARD_COLUMNS)}, (_, i) =>
    icons.slice(i * CARD_COLUMNS, (i + 1) * CARD_COLUMNS),
  );

/** Every drawing, with the ones that suit the item's name first. `onPick` gets null for none. */
const PickIconScreen = ({name, onPick, onBack}) => {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const sections = useMemo(() => {
    const found = query.trim()
      ? [{title: 'Matches', icons: suggestIcons(query, 40)}]
      : [{title: 'Suggested', icons: suggestIcons(name)}, ...LIBRARY];
    return found
      .filter(section => section.icons.length > 0)
      .map(section => ({title: section.title, data: inRows(section.icons)}));
  }, [name, query]);

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[styles.screen, {paddingTop: insets.top, backgroundColor: c.bg}]}>
      <Header
        title={`Icon for ${name}`}
        onBack={onBack}
        action={<TextButton text="No icon" onPress={() => onPick(null)} color={c.muted} />}
      />
      <View style={styles.search}>
        <Field placeholder="Search icons" value={query} onChangeText={setQuery} />
      </View>
      <SectionList
        sections={sections}
        keyExtractor={row => row[0].key}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        renderSectionHeader={({section}) => (
          <Text style={[styles.section, {color: c.ink}]}>{section.title}</Text>
        )}
        renderItem={({item: row}) => (
          <CardRow
            cards={row.map(icon => ({name: icon.name, icon: icon.key}))}
            onPick={card => onPick(card.icon)}
          />
        )}
        ListEmptyComponent={
          <Text style={[styles.empty, {color: c.muted}]}>
            No icon matches that. Try a simpler word, like “fish” or “jar”.
          </Text>
        }
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  screen: {flex: 1},
  search: {paddingHorizontal: 20, paddingBottom: 8},
  content: {paddingHorizontal: 20, paddingBottom: 40},
  section: {fontSize: 18, fontWeight: '700', marginTop: 16, marginBottom: 10},
  empty: {fontSize: 16, lineHeight: 23, paddingVertical: 16},
});

export default PickIconScreen;
