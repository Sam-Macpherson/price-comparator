import React from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Chips, Header, PrimaryButton, SecondaryButton} from '../components/ui';
import {THEME_OPTIONS, useColors} from '../theme';

const SettingsScreen = ({themeChoice, onTheme, priceCount, onExport, onImport, onBack}) => {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, {paddingTop: insets.top, backgroundColor: c.bg}]}>
      <Header title="Settings" onBack={onBack} />
      <ScrollView contentContainerStyle={[styles.content, {paddingBottom: insets.bottom + 24}]}>
        <Text style={[styles.section, {color: c.ink}]}>Theme</Text>
        <Chips options={THEME_OPTIONS} value={themeChoice} onChange={onTheme} />
        <Text style={[styles.section, styles.spaced, {color: c.ink}]}>Backup</Text>
        <Text style={[styles.body, {color: c.muted}]}>
          {priceCount === 1 ? '1 price is' : `${priceCount} prices are`} stored only on this phone.
          Save a backup file somewhere safe, such as Google Drive. Importing one adds the prices
          that are missing here and never deletes any.
        </Text>
        <PrimaryButton text="Export backup" onPress={onExport} disabled={priceCount === 0} />
        <SecondaryButton text="Import backup" onPress={onImport} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {flex: 1},
  content: {paddingHorizontal: 20, paddingTop: 8, gap: 12},
  section: {fontSize: 18, fontWeight: '700'},
  spaced: {marginTop: 24},
  body: {fontSize: 16, lineHeight: 23, marginBottom: 4},
});

export default SettingsScreen;
