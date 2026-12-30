# price-comparator
Used for tracking prices of specific goods from various retailers over time.

Record a price at the shelf and see it in other units, next to the best price recorded so far.
Mark sale prices as on sale to build up a sale history without them counting as a store's usual price.
Prices are stored only on the phone; use Settings > Export backup to keep a copy.

## Building
Needs Node 22+, JDK 17 and the Android SDK. With a phone connected over USB:

```
npm install
cd android
.\gradlew.bat installRelease
```

`npm test` runs the unit conversion and comparison tests.
