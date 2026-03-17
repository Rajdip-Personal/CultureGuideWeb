// Quick helper to clear restaurant caches
// Run this in the app console if needed

const AsyncStorage = require('@react-native-async-storage/async-storage').default;

async function clearRestaurantCaches() {
  const allKeys = await AsyncStorage.getAllKeys();
  const cacheKeys = allKeys.filter(k => 
    k.includes('ai_cache') || 
    k.includes('restaurant_cache') ||
    k.includes('routing_profile')
  );
  
  console.log('Found cache keys to clear:', cacheKeys.length);
  
  if (cacheKeys.length > 0) {
    await AsyncStorage.multiRemove(cacheKeys);
    console.log('✅ Cleared all restaurant caches!');
  } else {
    console.log('No caches found');
  }
}

clearRestaurantCaches();
