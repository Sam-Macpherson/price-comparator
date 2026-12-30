import {Alert, NativeModules} from 'react-native';
import {mergePrices, parseBackup, serializeBackup} from './prices';

const exportBackup = async prices => {
  try {
    const fileName = `price-backup-${new Date().toISOString().slice(0, 10)}.json`;
    if (await NativeModules.BackupFile.save(fileName, serializeBackup(prices))) {
      Alert.alert('Backup saved', `${prices.length} prices exported.`);
    }
  } catch (e) {
    Alert.alert("Couldn't save the backup", e.message);
  }
};

/** Asks for a backup file and passes `update` the merged prices. */
const importBackup = async (prices, update) => {
  try {
    const contents = await NativeModules.BackupFile.open();
    if (contents === null) {
      return;
    }
    const merged = mergePrices(prices, parseBackup(contents));
    if (await update(merged)) {
      const added = merged.length - prices.length;
      Alert.alert('Backup imported', added ? `${added} prices added.` : 'Nothing new to add.');
    }
  } catch (e) {
    Alert.alert("Couldn't import the backup", e.message);
  }
};

export {exportBackup, importBackup};
