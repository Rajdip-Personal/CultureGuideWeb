const AsyncStorage = require('@react-native-async-storage/async-storage').default;

async function clearCache() {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const cacheKeys = keys.filter(key => key.includes('restaurant_recs:'));
    console.log(`Found ${cacheKeys.length} cache keys to clear:`, cacheKeys);
    await AsyncStorage.multiRemove(cacheKeys);
    console.log('✅ Cache cleared successfully');
  } catch (error) {
    console.error('Failed to clear cache:', error);
  }
}

clearCache();
