// Clear restaurant cache
const AsyncStorage = require('@react-native-async-storage/async-storage').default;

async function clearCache() {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const cacheKeys = keys.filter(k => k.includes('@culture_guide:ai_cache'));
    
    console.log(`Found ${cacheKeys.length} cached items`);
    
    if (cacheKeys.length > 0) {
      await AsyncStorage.multiRemove(cacheKeys);
      console.log('✅ Cache cleared successfully');
    } else {
      console.log('ℹ️ No cache found');
    }
  } catch (error) {
    console.error('Error clearing cache:', error);
  }
}

clearCache();
