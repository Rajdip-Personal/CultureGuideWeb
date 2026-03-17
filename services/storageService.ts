import AsyncStorage from '@react-native-async-storage/async-storage';
import { Tour, UserSettings, DietaryPreferences, Restaurant, DailyItinerary, TokenUsage } from '../types';
import { SCORING_VERSION } from '../utils/recommendationRanker';

const EXHIBITS_KEY = '@culture_guide:exhibits';
const FAVORITES_KEY = '@culture_guide:favorites';
const MAP_CACHE_KEY = '@culture_guide:map_cached';
const MAP_DATA_KEY = '@culture_guide:map_data';
const TOURS_KEY = '@culture_guide:tours';
const SETTINGS_KEY = '@culture_guide:settings';
const ARTWORK_CACHE_KEY = '@culture_guide:artwork_cache';
const RESTAURANT_CACHE_KEY = '@culture_guide:restaurant_cache';
const SELECTED_CITY_KEY = '@culture_guide:selected_city';
const USER_LOCATION_KEY = '@culture_guide:user_location';
const ITINERARY_KEY_PREFIX = '@culture_guide:itinerary';
const TOKEN_USAGE_KEY = '@culture_guide:token_usage';
const GEOCODING_CACHE_KEY = '@culture_guide:geocoding_cache';

export const storageService = {
  // Exhibits
  async saveExhibits(exhibits: any[]) {
    try {
      await AsyncStorage.setItem(EXHIBITS_KEY, JSON.stringify(exhibits));
    } catch (error) {
      console.error('Error saving exhibits:', error);
    }
  },

  async getExhibits() {
    try {
      const data = await AsyncStorage.getItem(EXHIBITS_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error loading exhibits:', error);
      return [];
    }
  },

  // Favorites
  async saveFavorites(favorites: string[]) {
    try {
      await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch (error) {
      console.error('Error saving favorites:', error);
    }
  },

  async getFavorites() {
    try {
      const data = await AsyncStorage.getItem(FAVORITES_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error loading favorites:', error);
      return [];
    }
  },

  // Map caching
  async cacheMap(mapUrl: string) {
    try {
      await AsyncStorage.setItem(MAP_CACHE_KEY, 'true');
      await AsyncStorage.setItem(MAP_DATA_KEY, mapUrl);
    } catch (error) {
      console.error('Error caching map:', error);
    }
  },

  async isMapCached() {
    try {
      const cached = await AsyncStorage.getItem(MAP_CACHE_KEY);
      return cached === 'true';
    } catch (error) {
      console.error('Error checking map cache:', error);
      return false;
    }
  },

  async getMapData() {
    try {
      const data = await AsyncStorage.getItem(MAP_DATA_KEY);
      return data || null;
    } catch (error) {
      console.error('Error getting map data:', error);
      return null;
    }
  },

  // Tours
  async saveTours(tours: Tour[]) {
    try {
      await AsyncStorage.setItem(TOURS_KEY, JSON.stringify(tours));
    } catch (error) {
      console.error('Error saving tours:', error);
    }
  },

  async getTours(): Promise<Tour[]> {
    try {
      const data = await AsyncStorage.getItem(TOURS_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error loading tours:', error);
      return [];
    }
  },

  async saveTour(tour: Tour) {
    try {
      const tours = await this.getTours();
      const existingIndex = tours.findIndex((t) => t.id === tour.id);
      if (existingIndex >= 0) {
        tours[existingIndex] = tour;
      } else {
        tours.push(tour);
      }
      await this.saveTours(tours);
    } catch (error) {
      console.error('Error saving tour:', error);
    }
  },

  async deleteTour(tourId: string) {
    try {
      const tours = await this.getTours();
      const filtered = tours.filter((t) => t.id !== tourId);
      await this.saveTours(filtered);
    } catch (error) {
      console.error('Error deleting tour:', error);
    }
  },

  async updateTourProgress(tourId: string, visitedArtworks: string[]) {
    try {
      const tours = await this.getTours();
      const tour = tours.find((t) => t.id === tourId);
      if (tour) {
        tour.visitedArtworks = visitedArtworks;
        tour.isCompleted = tour.artworkIds.length === visitedArtworks.length;
        await this.saveTour(tour);
      }
    } catch (error) {
      console.error('Error updating tour progress:', error);
    }
  },

  // Settings
  async saveSettings(settings: UserSettings) {
    try {
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (error) {
      console.error('Error saving settings:', error);
    }
  },

  async getSettings(): Promise<UserSettings> {
    try {
      const data = await AsyncStorage.getItem(SETTINGS_KEY);
      if (data) {
        return JSON.parse(data);
      }
      // Return default settings
      return {
        dietaryPreferences: {
          vegetarian: false,
          vegan: false,
          glutenFree: false,
          dairyFree: false,
          nutAllergies: false,
          noBeef: false,
          halal: false,
          kosher: false,
          otherAllergies: ''
        }
      };
    } catch (error) {
      console.error('Error loading settings:', error);
      return {
        dietaryPreferences: {
          vegetarian: false,
          vegan: false,
          glutenFree: false,
          dairyFree: false,
          nutAllergies: false,
          noBeef: false,
          halal: false,
          kosher: false,
          otherAllergies: ''
        }
      };
    }
  },

  async saveDietaryPreferences(preferences: DietaryPreferences) {
    try {
      const settings = await this.getSettings();
      settings.dietaryPreferences = preferences;
      await this.saveSettings(settings);
    } catch (error) {
      console.error('Error saving dietary preferences:', error);
    }
  },

  async getDietaryPreferences(): Promise<DietaryPreferences> {
    try {
      const settings = await this.getSettings();
      return settings.dietaryPreferences;
    } catch (error) {
      console.error('Error loading dietary preferences:', error);
      return {
        vegetarian: false,
        vegan: false,
        glutenFree: false,
        dairyFree: false,
        nutAllergies: false,
        noBeef: false,
        halal: false,
        kosher: false,
        otherAllergies: ''
      };
    }
  },

  // Artwork caching
  async cacheArtworkImage(artworkId: string, imageUrl: string) {
    try {
      const cache = await this.getArtworkImageCache();
      cache[artworkId] = imageUrl;
      await AsyncStorage.setItem(ARTWORK_CACHE_KEY, JSON.stringify(cache));
    } catch (error) {
      console.error('Error caching artwork image:', error);
    }
  },

  async isArtworkCached(artworkId: string): Promise<boolean> {
    try {
      const cache = await this.getArtworkImageCache();
      return !!cache[artworkId];
    } catch (error) {
      console.error('Error checking artwork cache:', error);
      return false;
    }
  },

  async getArtworkImageCache(): Promise<{[key: string]: string}> {
    try {
      const data = await AsyncStorage.getItem(ARTWORK_CACHE_KEY);
      return data ? JSON.parse(data) : {};
    } catch (error) {
      console.error('Error getting artwork cache:', error);
      return {};
    }
  },

  // Restaurant caching
  async cacheRestaurants(cityId: string, restaurants: Restaurant[]) {
    try {
      const cacheData = {
        restaurants,
        timestamp: Date.now()
      };
      await AsyncStorage.setItem(`${RESTAURANT_CACHE_KEY}:${cityId}`, JSON.stringify(cacheData));
    } catch (error) {
      console.error('Error caching restaurants:', error);
    }
  },

  async getCachedRestaurants(cityId: string): Promise<Restaurant[] | null> {
    try {
      const data = await AsyncStorage.getItem(`${RESTAURANT_CACHE_KEY}:${cityId}`);
      if (data) {
        const cacheData = JSON.parse(data);
        // Check if cache is still fresh (24 hours)
        const isFresh = await this.isCacheFresh(`${RESTAURANT_CACHE_KEY}:${cityId}`, 1440); // 24 hours in minutes
        if (isFresh) {
          return cacheData.restaurants;
        }
      }
      return null;
    } catch (error) {
      console.error('Error getting cached restaurants:', error);
      return null;
    }
  },

  async isCacheFresh(cacheKey: string, maxAgeMinutes: number): Promise<boolean> {
    try {
      const data = await AsyncStorage.getItem(cacheKey);
      if (data) {
        const cacheData = JSON.parse(data);
        const ageMinutes = (Date.now() - cacheData.timestamp) / (1000 * 60);
        return ageMinutes < maxAgeMinutes;
      }
      return false;
    } catch (error) {
      console.error('Error checking cache freshness:', error);
      return false;
    }
  },

  // City selection
  async saveSelectedCity(cityId: string) {
    try {
      await AsyncStorage.setItem(SELECTED_CITY_KEY, cityId);
    } catch (error) {
      console.error('Error saving selected city:', error);
    }
  },

  async getSelectedCity(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(SELECTED_CITY_KEY);
    } catch (error) {
      console.error('Error getting selected city:', error);
      return null;
    }
  },

  // Location caching
  async cacheUserLocation(location: { latitude: number; longitude: number; timestamp: number }) {
    try {
      await AsyncStorage.setItem(USER_LOCATION_KEY, JSON.stringify(location));
    } catch (error) {
      console.error('Error caching user location:', error);
    }
  },

  async getCachedUserLocation(): Promise<{ latitude: number; longitude: number; timestamp: number } | null> {
    try {
      const data = await AsyncStorage.getItem(USER_LOCATION_KEY);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Error getting cached user location:', error);
      return null;
    }
  },

  // Enhanced restaurant caching with location context
  async cacheRestaurantsWithLocation(
    cityId: string,
    restaurants: Restaurant[],
    location: { latitude: number; longitude: number }
  ) {
    try {
      const cacheData = {
        restaurants,
        location,
        timestamp: Date.now()
      };
      await AsyncStorage.setItem(`${RESTAURANT_CACHE_KEY}:${cityId}`, JSON.stringify(cacheData));
    } catch (error) {
      console.error('Error caching restaurants with location:', error);
    }
  },

  async getCachedRestaurantsWithLocation(
    cityId: string,
    currentLocation: { latitude: number; longitude: number }
  ): Promise<Restaurant[] | null> {
    try {
      const data = await AsyncStorage.getItem(`${RESTAURANT_CACHE_KEY}:${cityId}`);
      if (!data) {
        return null;
      }

      const cacheData = JSON.parse(data);

      // Check if cache is still fresh (24 hours)
      const ageHours = (Date.now() - cacheData.timestamp) / (1000 * 60 * 60);
      if (ageHours > 24) {
        console.log('Restaurant cache expired (24hr TTL)');
        return null;
      }

      // Check if user has moved significantly (>500m)
      if (cacheData.location) {
        const { calculateDistance } = require('./locationService');
        const distance = calculateDistance(
          cacheData.location.latitude,
          cacheData.location.longitude,
          currentLocation.latitude,
          currentLocation.longitude
        );

        if (distance > 500) { // 500 meters
          console.log(`User moved ${distance}m, cache invalidated`);
          return null;
        }
      }

      return cacheData.restaurants;
    } catch (error) {
      console.error('Error getting cached restaurants with location:', error);
      return null;
    }
  },

  // Clear all data
  async clearAll() {
    try {
      await AsyncStorage.multiRemove([
        EXHIBITS_KEY,
        FAVORITES_KEY,
        MAP_CACHE_KEY,
        MAP_DATA_KEY,
        TOURS_KEY,
        SETTINGS_KEY,
        ARTWORK_CACHE_KEY,
        SELECTED_CITY_KEY
      ]);
      // Clear restaurant caches (dynamically keyed)
      const allKeys = await AsyncStorage.getAllKeys();
      const restaurantKeys = allKeys.filter(key => key.startsWith(RESTAURANT_CACHE_KEY));
      if (restaurantKeys.length > 0) {
        await AsyncStorage.multiRemove(restaurantKeys);
      }
    } catch (error) {
      console.error('Error clearing storage:', error);
    }
  },

  // Clear only cache data (keep settings and tours)
  async clearCaches() {
    try {
      await AsyncStorage.multiRemove([
        MAP_CACHE_KEY,
        MAP_DATA_KEY,
        ARTWORK_CACHE_KEY
      ]);
      // Clear restaurant caches
      const allKeys = await AsyncStorage.getAllKeys();
      const restaurantKeys = allKeys.filter(key => key.startsWith(RESTAURANT_CACHE_KEY));
      if (restaurantKeys.length > 0) {
        await AsyncStorage.multiRemove(restaurantKeys);
      }
    } catch (error) {
      console.error('Error clearing caches:', error);
    }
  },

  // Itinerary storage
  async saveItinerary(itinerary: DailyItinerary): Promise<void> {
    try {
      const key = `${ITINERARY_KEY_PREFIX}:${itinerary.cityId}:${itinerary.date}`;
      console.log('[storageService] 💾 Saving itinerary with key:', key);
      console.log('[storageService] Itinerary data:', {
        id: itinerary.id,
        date: itinerary.date,
        cityId: itinerary.cityId,
        attractionCount: itinerary.attractions.length,
        hasHotel: !!itinerary.hotelLocation,
        hotelName: itinerary.hotelLocation?.name,
        hotelSource: itinerary.hotelLocation?.source
      });
      await AsyncStorage.setItem(key, JSON.stringify(itinerary));
      console.log('[storageService] ✅ Itinerary saved successfully');
    } catch (error) {
      console.error('[storageService] ❌ Error saving itinerary:', error);
    }
  },

  async getItinerary(date: string, cityId: string): Promise<DailyItinerary | null> {
    try {
      const key = `${ITINERARY_KEY_PREFIX}:${cityId}:${date}`;
      console.log('[storageService] 🔍 Looking for itinerary with key:', key);
      const data = await AsyncStorage.getItem(key);

      if (data) {
        const parsed = JSON.parse(data);
        console.log('[storageService] ✅ Found itinerary:', {
          id: parsed.id,
          date: parsed.date,
          cityId: parsed.cityId,
          attractionCount: parsed.attractions?.length || 0,
          hasHotel: !!parsed.hotelLocation,
          hotelName: parsed.hotelLocation?.name,
          hotelSource: parsed.hotelLocation?.source
        });
        return parsed;
      } else {
        console.log('[storageService] ❌ No itinerary found for key:', key);

        // Debug: List all itinerary keys in storage
        const allKeys = await AsyncStorage.getAllKeys();
        const itineraryKeys = allKeys.filter(k => k.startsWith(ITINERARY_KEY_PREFIX));
        console.log('[storageService] 📋 All itinerary keys in storage:', itineraryKeys);

        return null;
      }
    } catch (error) {
      console.error('[storageService] ❌ Error loading itinerary:', error);
      return null;
    }
  },

  async getAllItineraries(cityId: string): Promise<DailyItinerary[]> {
    try {
      const allKeys = await AsyncStorage.getAllKeys();
      const itineraryKeys = allKeys.filter(key => key.startsWith(`${ITINERARY_KEY_PREFIX}:${cityId}:`));

      if (itineraryKeys.length === 0) {
        return [];
      }

      const items = await AsyncStorage.multiGet(itineraryKeys);
      const itineraries: DailyItinerary[] = [];

      for (const [, value] of items) {
        if (value) {
          itineraries.push(JSON.parse(value));
        }
      }

      // Sort by date (most recent first)
      return itineraries.sort((a, b) => b.date.localeCompare(a.date));
    } catch (error) {
      console.error('Error loading all itineraries:', error);
      return [];
    }
  },

  async deleteItinerary(id: string): Promise<void> {
    try {
      const allKeys = await AsyncStorage.getAllKeys();
      const itineraryKeys = allKeys.filter(key => key.startsWith(ITINERARY_KEY_PREFIX));

      for (const key of itineraryKeys) {
        const data = await AsyncStorage.getItem(key);
        if (data) {
          const itinerary = JSON.parse(data);
          if (itinerary.id === id) {
            await AsyncStorage.removeItem(key);
            break;
          }
        }
      }
    } catch (error) {
      console.error('Error deleting itinerary:', error);
    }
  },

  // Token usage tracking for OpenAI API
  async saveTokenUsage(usage: TokenUsage): Promise<void> {
    try {
      await AsyncStorage.setItem(TOKEN_USAGE_KEY, JSON.stringify(usage));
    } catch (error) {
      console.error('Error saving token usage:', error);
    }
  },

  async getTokenUsage(): Promise<TokenUsage | null> {
    try {
      const data = await AsyncStorage.getItem(TOKEN_USAGE_KEY);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Error loading token usage:', error);
      return null;
    }
  },

  // Geocoding cache with 30-day TTL
  async cacheGeocodingResult(
    attractionName: string,
    cityId: string,
    coordinates: { latitude: number; longitude: number }
  ): Promise<void> {
    try {
      const cache = await this.getGeocodingCache();
      const key = `${cityId}:${attractionName.toLowerCase()}`;
      cache[key] = {
        coordinates,
        timestamp: Date.now()
      };
      await AsyncStorage.setItem(GEOCODING_CACHE_KEY, JSON.stringify(cache));
    } catch (error) {
      console.error('Error caching geocoding result:', error);
    }
  },

  async getCachedGeocodingResult(
    attractionName: string,
    cityId: string
  ): Promise<{ latitude: number; longitude: number } | null> {
    try {
      const cache = await this.getGeocodingCache();
      const key = `${cityId}:${attractionName.toLowerCase()}`;
      const cached = cache[key];

      if (!cached) {
        return null;
      }

      // Check if cache is still fresh (30 days)
      const ageMs = Date.now() - cached.timestamp;
      const ageDays = ageMs / (1000 * 60 * 60 * 24);

      if (ageDays > 30) {
        // Cache expired
        delete cache[key];
        await AsyncStorage.setItem(GEOCODING_CACHE_KEY, JSON.stringify(cache));
        return null;
      }

      return cached.coordinates;
    } catch (error) {
      console.error('Error getting cached geocoding result:', error);
      return null;
    }
  },

  async getGeocodingCache(): Promise<{
    [key: string]: { coordinates: { latitude: number; longitude: number }; timestamp: number }
  }> {
    try {
      const data = await AsyncStorage.getItem(GEOCODING_CACHE_KEY);
      return data ? JSON.parse(data) : {};
    } catch (error) {
      console.error('Error getting geocoding cache:', error);
      return {};
    }
  },

  // Generic storage helpers for services
  async getItem(key: string): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(key);
    } catch (error) {
      console.error(`Error getting item ${key}:`, error);
      return null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    try {
      await AsyncStorage.setItem(key, value);
    } catch (error) {
      console.error(`Error setting item ${key}:`, error);
    }
  },

  async removeItem(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error(`Error removing item ${key}:`, error);
    }
  },

  /**
   * Clear expired cache entries and old scoring version entries
   * Runs on app startup to prevent AsyncStorage from hitting 6MB limit
   *
   * @returns Stats about deleted entries
   */
  async clearExpiredCache(): Promise<{
    deletedCount: number;
    freedKeys: string[];
    errors: string[];
  }> {
    const freedKeys: string[] = [];
    const errors: string[] = [];
    let expiredCount = 0;
    let oldVersionCount = 0;

    try {
      console.log('[StorageService] Starting cache cleanup...');

      // Get all keys from AsyncStorage
      const allKeys = await AsyncStorage.getAllKeys();
      console.log(`[StorageService] Scanning ${allKeys.length} keys for cleanup`);

      for (const key of allKeys) {
        try {
          // Skip permanent keys (dietary preferences, itineraries, settings, etc.)
          if (
            key.includes('dietary_preferences') ||
            key.startsWith(ITINERARY_KEY_PREFIX) ||
            key.startsWith('@culture_guide:itinerary') ||
            key === SETTINGS_KEY ||
            key === TOURS_KEY ||
            key === SELECTED_CITY_KEY ||
            key === TOKEN_USAGE_KEY ||
            key === GEOCODING_CACHE_KEY ||
            key.includes('routing_profile')
          ) {
            continue; // Never delete permanent keys
          }

          // Check AI cache entries
          if (key.startsWith('@culture_guide:ai_cache:')) {
            // Skip pinned entries (protected by "Download for Offline")
            const rawValue = await AsyncStorage.getItem(key);
            if (rawValue) {
              try {
                const wrapper = JSON.parse(rawValue);
                if (wrapper.__pinned === true) continue;
              } catch {
                // Not valid JSON — will be handled below
              }
            }

            // Check for old scoring version
            if (!key.includes(`:v${SCORING_VERSION}`)) {
              await AsyncStorage.removeItem(key);
              freedKeys.push(key);
              oldVersionCount++;
              continue;
            }

            // Check expiration
            if (rawValue) {
              try {
                const parsed = JSON.parse(rawValue);
                if (parsed.expiresAt && parsed.expiresAt < Date.now()) {
                  await AsyncStorage.removeItem(key);
                  freedKeys.push(key);
                  expiredCount++;
                }
              } catch (parseError) {
                // Invalid JSON, treat as expired
                await AsyncStorage.removeItem(key);
                freedKeys.push(key);
                expiredCount++;
              }
            }
          }

          // Check restaurant cache entries
          if (key.startsWith('@culture_guide:restaurant_cache:')) {
            const value = await AsyncStorage.getItem(key);
            if (value) {
              try {
                const parsed = JSON.parse(value);
                // Check expiration (24 hour TTL)
                if (parsed.timestamp && (Date.now() - parsed.timestamp) > (24 * 60 * 60 * 1000)) {
                  await AsyncStorage.removeItem(key);
                  freedKeys.push(key);
                  expiredCount++;
                } else if (!parsed.timestamp) {
                  // No timestamp field, treat as expired
                  await AsyncStorage.removeItem(key);
                  freedKeys.push(key);
                  expiredCount++;
                }
              } catch (parseError) {
                // Invalid JSON, treat as expired
                await AsyncStorage.removeItem(key);
                freedKeys.push(key);
                expiredCount++;
              }
            }
          }
        } catch (error) {
          // Log error but continue processing other keys
          const errorMsg = `Failed to process key ${key}: ${error}`;
          errors.push(errorMsg);
          console.warn(`[StorageService] ${errorMsg}`);
        }
      }

      const deletedCount = expiredCount + oldVersionCount;
      console.log(`[StorageService] Cache cleanup: deleted ${expiredCount} expired entries`);
      console.log(`[StorageService] Cache cleanup: deleted ${oldVersionCount} old scoring version entries`);
      console.log(`[StorageService] Cache cleanup complete: ${deletedCount} total entries deleted`);

      return {
        deletedCount,
        freedKeys,
        errors
      };
    } catch (error) {
      console.error('[StorageService] Cache cleanup failed:', error);
      errors.push(`Fatal error: ${error}`);
      return {
        deletedCount: freedKeys.length,
        freedKeys,
        errors
      };
    }
  },

  /**
   * Get storage statistics
   * Useful for debugging storage issues
   *
   * @returns Storage stats including key counts and estimated size
   */
  async getStorageStats(): Promise<{
    totalKeys: number;
    aiCacheKeys: number;
    restaurantCacheKeys: number;
    otherKeys: number;
    estimatedSizeBytes: number;
  }> {
    try {
      const allKeys = await AsyncStorage.getAllKeys();
      let aiCacheKeys = 0;
      let restaurantCacheKeys = 0;
      let estimatedSizeBytes = 0;

      for (const key of allKeys) {
        if (key.startsWith('@culture_guide:ai_cache:')) {
          aiCacheKeys++;
        } else if (key.startsWith('@culture_guide:restaurant_cache:')) {
          restaurantCacheKeys++;
        }

        // Estimate size by getting value length
        try {
          const value = await AsyncStorage.getItem(key);
          if (value) {
            estimatedSizeBytes += key.length + value.length;
          }
        } catch (error) {
          console.warn(`[StorageService] Failed to get size for key ${key}`);
        }
      }

      const otherKeys = allKeys.length - aiCacheKeys - restaurantCacheKeys;
      const estimatedKB = (estimatedSizeBytes / 1024).toFixed(2);

      console.log(`[StorageService] Storage stats: ${allKeys.length} keys, ~${estimatedKB}KB estimated`);
      console.log(`[StorageService]   - AI cache: ${aiCacheKeys} keys`);
      console.log(`[StorageService]   - Restaurant cache: ${restaurantCacheKeys} keys`);
      console.log(`[StorageService]   - Other: ${otherKeys} keys`);

      return {
        totalKeys: allKeys.length,
        aiCacheKeys,
        restaurantCacheKeys,
        otherKeys,
        estimatedSizeBytes
      };
    } catch (error) {
      console.error('[StorageService] Failed to get storage stats:', error);
      return {
        totalKeys: 0,
        aiCacheKeys: 0,
        restaurantCacheKeys: 0,
        otherKeys: 0,
        estimatedSizeBytes: 0
      };
    }
  },

  /**
   * Clear all cache for a specific city
   * Used by "Clear Cache & Regenerate" button
   *
   * @param cityId - City identifier (e.g., "paris", "venice", "rome")
   * @returns Number of deleted entries
   */
  async clearAllCityCache(cityId: string): Promise<number> {
    try {
      console.log(`[StorageService] Clearing all cache for cityId=${cityId}`);

      const allKeys = await AsyncStorage.getAllKeys();
      const keysToDelete: string[] = [];

      for (const key of allKeys) {
        // Match AI cache entries for this city
        if (key.startsWith(`@culture_guide:ai_cache:${cityId}:`)) {
          keysToDelete.push(key);
        }
        // Match restaurant cache entries for this city
        if (key === `@culture_guide:restaurant_cache:${cityId}`) {
          keysToDelete.push(key);
        }
      }

      if (keysToDelete.length > 0) {
        await AsyncStorage.multiRemove(keysToDelete);
        console.log(`[StorageService] Cleared all cache for cityId=${cityId}: ${keysToDelete.length} entries`);
      } else {
        console.log(`[StorageService] No cache entries found for cityId=${cityId}`);
      }

      return keysToDelete.length;
    } catch (error) {
      console.error(`[StorageService] Failed to clear cache for cityId=${cityId}:`, error);
      return 0;
    }
  },

  /**
   * Find ANY cached recommendations for a city+meal, even if expired or from old scoring versions.
   * Used as a last-resort fallback when Tier 3 AI generation fails (offline/network error).
   *
   * Searches all AsyncStorage keys matching the pattern:
   *   @culture_guide:ai_cache:{cityId}:*:{mealType}:v*
   *
   * Returns the freshest cache entry found (preferring non-expired over expired).
   */
  async findAnyCacheForMeal(
    cityId: string,
    mealType: string
  ): Promise<{
    recommendations: any[];
    isStale: boolean;
    staleCacheWarning?: string;
    generatedAt: number;
  } | null> {
    try {
      const allKeys = await AsyncStorage.getAllKeys();

      // Filter keys matching this city and meal type (any route hash, any version)
      const matchingKeys = allKeys.filter(key => {
        const prefix = `@culture_guide:ai_cache:${cityId}:`;
        if (!key.startsWith(prefix)) return false;
        // Key format: @culture_guide:ai_cache:{cityId}:{routeHash}:{mealType}:v{version}
        const remainder = key.slice(prefix.length); // routeHash:mealType:vN
        const parts = remainder.split(':');
        // parts = [routeHash, mealType, vN]
        return parts.length >= 2 && parts[1] === mealType;
      });

      if (matchingKeys.length === 0) return null;

      // Parse all matching entries
      let bestFresh: { recommendations: any[]; generatedAt: number } | null = null;
      let bestStale: { recommendations: any[]; generatedAt: number; expiresAt: number } | null = null;

      for (const key of matchingKeys) {
        const raw = await AsyncStorage.getItem(key);
        if (!raw) continue;

        try {
          let data = JSON.parse(raw);

          // Unwrap pinned entries: { __pinned: true, data: "..." }
          if (data.__pinned === true && data.data) {
            data = JSON.parse(data.data);
          }

          if (!data.recommendations || data.recommendations.length === 0) continue;

          const isFresh = data.expiresAt && data.expiresAt > Date.now();

          if (isFresh) {
            if (!bestFresh || data.generatedAt > bestFresh.generatedAt) {
              bestFresh = { recommendations: data.recommendations, generatedAt: data.generatedAt };
            }
          } else {
            if (!bestStale || data.generatedAt > bestStale.generatedAt) {
              bestStale = { recommendations: data.recommendations, generatedAt: data.generatedAt, expiresAt: data.expiresAt };
            }
          }
        } catch {
          // Skip unparseable entries
        }
      }

      // Prefer fresh over stale
      if (bestFresh) {
        return {
          recommendations: bestFresh.recommendations,
          isStale: false,
          generatedAt: bestFresh.generatedAt,
        };
      }

      if (bestStale) {
        const ageMs = Date.now() - bestStale.generatedAt;
        const ageHours = Math.round(ageMs / 3600000);
        return {
          recommendations: bestStale.recommendations,
          isStale: true,
          staleCacheWarning: `Using cached data from ${ageHours} hour${ageHours !== 1 ? 's' : ''} ago (offline fallback)`,
          generatedAt: bestStale.generatedAt,
        };
      }

      return null;
    } catch (error) {
      console.error('[StorageService] findAnyCacheForMeal failed:', error);
      return null;
    }
  },

  /**
   * Store a cache entry with a pinned flag so clearExpiredCache won't delete it.
   * Used by cache warmer for "Download for Offline" functionality.
   */
  async setPinnedCache(key: string, data: string): Promise<void> {
    const wrapper = JSON.stringify({ __pinned: true, data });
    await AsyncStorage.setItem(key, wrapper);
  },

  /**
   * Check if a cache entry is pinned (protected from cleanup).
   */
  async isPinned(key: string): Promise<boolean> {
    try {
      const raw = await AsyncStorage.getItem(key);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return parsed.__pinned === true;
    } catch {
      return false;
    }
  },
};
