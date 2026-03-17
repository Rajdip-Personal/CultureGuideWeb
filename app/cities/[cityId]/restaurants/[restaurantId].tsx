/**
 * Restaurant Detail Screen
 *
 * Displays detailed information about a specific restaurant.
 * Shows: name, rating, location, cuisine, famous dishes, safe dishes placeholder, hours
 */

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect, useCallback } from 'react';
import { useLocalSearchParams, Stack, router, useFocusEffect } from 'expo-router';
import { Restaurant, DietaryPreferences } from '../../../../types';
import { storageService } from '../../../../services/storageService';
import { formatDistance } from '../../../../services/locationService';
import EmptyState from '../../../../components/EmptyState';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function RestaurantDetailScreen() {
  const { cityId, restaurantId } = useLocalSearchParams<{
    cityId: string;
    restaurantId: string;
  }>();

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [dietaryPreferences, setDietaryPreferences] =
    useState<DietaryPreferences | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadRestaurant();
  }, [restaurantId]);

  // Re-read dietary preferences when screen regains focus (e.g., after settings change)
  useFocusEffect(
    useCallback(() => {
      storageService.getDietaryPreferences().then(prefs => {
        setDietaryPreferences(prefs);
      });
    }, [])
  );

  async function loadRestaurant() {
    try {
      console.log('[RestaurantDetail] Loading restaurant:', restaurantId, 'for city:', cityId);

      // Load dietary preferences
      const prefs = await storageService.getDietaryPreferences();
      setDietaryPreferences(prefs);

      // Strategy: Check multiple caches in priority order

      // 1. Try nearby restaurants cache
      const nearbyCache = await storageService.getCachedRestaurants(cityId);
      if (nearbyCache) {
        const found = nearbyCache.find((r) => r.id === restaurantId);
        if (found) {
          console.log('[RestaurantDetail] Found in nearby cache');
          setRestaurant(found);
          return;
        }
      }

      // 2. Try itinerary recommendations cache (updated pattern)
      const allKeys = await AsyncStorage.getAllKeys();
      console.log('[RestaurantDetail] Total storage keys:', allKeys.length);

      const cacheKeys = allKeys.filter(k =>
        k.includes(`@culture_guide:ai_cache:${cityId}:`) ||
        k.includes(`ai_cache:${cityId}:`)
      );

      console.log(`[RestaurantDetail] Found ${cacheKeys.length} cache keys for ${cityId}`);
      if (cacheKeys.length > 0) {
        console.log('[RestaurantDetail] Cache keys:', cacheKeys);
      }

      for (const key of cacheKeys) {
        console.log(`[RestaurantDetail] Checking: ${key}`);
        const cacheData = await AsyncStorage.getItem(key);

        if (cacheData) {
          const parsed = JSON.parse(cacheData);
          console.log('[RestaurantDetail] Cache structure:', Object.keys(parsed));

          // Handle different cache formats
          let allRecs: any[] = [];

          // New format: single meal type per cache
          if (Array.isArray(parsed)) {
            console.log('[RestaurantDetail] Format: Direct array, count:', parsed.length);
            allRecs = parsed;
          } else if (parsed.recommendations && Array.isArray(parsed.recommendations)) {
            // Direct recommendations array
            console.log('[RestaurantDetail] Format: recommendations array, count:', parsed.recommendations.length);
            allRecs = parsed.recommendations;
          } else if (parsed.data) {
            // Old format: multiple meal types
            console.log('[RestaurantDetail] Format: data object with meals');
            allRecs = [
              ...(parsed.data?.breakfast || []),
              ...(parsed.data?.lunch || []),
              ...(parsed.data?.dinner || [])
            ];
          }

          console.log(`[RestaurantDetail] Searching ${allRecs.length} restaurants for ID: ${restaurantId}`);

          // Log first few IDs to help debugging
          if (allRecs.length > 0) {
            const sampleIds = allRecs.slice(0, 3).map(r => r.id || r.placeId || 'no-id');
            console.log('[RestaurantDetail] Sample IDs from cache:', sampleIds);
          }

          const found = allRecs.find((r: any) => {
            const idMatch = r.id === restaurantId;
            const placeIdMatch = r.placeId === restaurantId;
            if (idMatch || placeIdMatch) {
              console.log('[RestaurantDetail] ✅ MATCH FOUND!', r.name);
            }
            return idMatch || placeIdMatch;
          });

          if (found) {
            console.log('[RestaurantDetail] ✅ Success! Using restaurant:', found.name);
            setRestaurant(found);
            return;
          } else {
            console.log(`[RestaurantDetail] ❌ Not found in this cache (searched ${allRecs.length} items)`);
          }
        }
      }

      console.error('[RestaurantDetail] ❌ Restaurant not found in any cache');
      console.error('[RestaurantDetail] Looking for ID:', restaurantId);
      console.error('[RestaurantDetail] Searched', cacheKeys.length, 'cache keys');
      console.error('[RestaurantDetail] Cache keys searched:', cacheKeys);
    } catch (error) {
      console.error('[RestaurantDetail] Failed to load restaurant:', error);
    } finally {
      setIsLoading(false);
    }
  }

  if (isLoading) {
    return (
      <>
        <Stack.Screen
          options={{
            title: 'Restaurant',
            headerShown: true,
            headerBackTitle: 'Back',
          }}
        />
        <SafeAreaView style={styles.container}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={styles.loadingText}>Loading restaurant...</Text>
          </View>
        </SafeAreaView>
      </>
    );
  }

  if (!restaurant) {
    return (
      <>
        <Stack.Screen
          options={{
            title: 'Restaurant',
            headerShown: true,
            headerBackTitle: 'Back',
          }}
        />
        <SafeAreaView style={styles.container}>
          <EmptyState
            icon="🍽️"
            title="Restaurant not found"
            message="Unable to load restaurant details. Please try again."
          />
        </SafeAreaView>
      </>
    );
  }

  const hasActivePref = hasActiveDietaryPreferences(dietaryPreferences);
  const safeDishesCount = countSafeDishes(restaurant, dietaryPreferences);

  return (
    <>
      <Stack.Screen
        options={{
          title: restaurant?.name || 'Restaurant',
          headerShown: true,
          headerBackTitle: 'Back',
        }}
      />
      <SafeAreaView style={styles.container}>
        <ScrollView>
        {restaurant.imageUrl && (
          <Image
            source={{ uri: restaurant.imageUrl }}
            style={styles.heroImage}
            resizeMode="cover"
          />
        )}

        <View style={styles.content}>
          {/* Header Section */}
          <View style={styles.headerSection}>
            <Text style={styles.name}>{restaurant.name}</Text>

            <View style={styles.ratingRow}>
              <Text style={styles.rating}>
                {restaurant.rating.toFixed(1)} ★
              </Text>
              <Text style={styles.reviews}>
                ({restaurant.reviewCount} reviews)
              </Text>
            </View>

            <View style={styles.metaRow}>
              <Text style={styles.price}>
                {'$'.repeat(restaurant.priceLevel || 2)}
              </Text>
              <View style={styles.separator} />
              <View
                style={[
                  styles.statusBadge,
                  restaurant.isOpenNow ? styles.statusOpen : styles.statusClosed,
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    restaurant.isOpenNow
                      ? styles.statusTextOpen
                      : styles.statusTextClosed,
                  ]}
                >
                  {restaurant.isOpenNow ? 'Open Now' : 'Closed'}
                </Text>
              </View>
            </View>
          </View>

          {/* Location Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Location</Text>
            <Text style={styles.address}>{restaurant.address}</Text>
            {restaurant.distance !== undefined && (
              <Text style={styles.distance}>
                {formatDistance(restaurant.distance)} away
              </Text>
            )}
          </View>

          {/* Cuisine Section */}
          {restaurant.cuisineTypes.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Cuisine</Text>
              <View style={styles.cuisineContainer}>
                {restaurant.cuisineTypes.map((cuisine) => (
                  <View key={cuisine} style={styles.cuisineChip}>
                    <Text style={styles.cuisineText}>{cuisine}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Famous Dishes Section */}
          {restaurant.famousFor.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Famous For</Text>
              {restaurant.famousFor.map((dish) => (
                <View key={dish} style={styles.dishItem}>
                  <Text style={styles.dishBullet}>•</Text>
                  <Text style={styles.dishText}>{dish}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Safe Dishes Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Safe Dishes for You</Text>

            {!hasActivePref ? (
              <View style={styles.infoBox}>
                <Text style={styles.infoText}>
                  💡 Set dietary preferences in Settings to see personalized safe
                  dish recommendations.
                </Text>
              </View>
            ) : safeDishesCount > 0 ? (
              renderSafeDishes(restaurant, dietaryPreferences!)
            ) : (
              <View style={styles.comingSoonBox}>
                <Text style={styles.comingSoonIcon}>🚀</Text>
                <Text style={styles.comingSoonTitle}>Coming Soon!</Text>
                <Text style={styles.comingSoonText}>
                  We're working on curating dietary-safe menu items for every
                  restaurant. This feature will be available soon.
                </Text>
              </View>
            )}
          </View>

          {/* Hours Section */}
          {restaurant.hours && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Hours</Text>
              {Object.entries(restaurant.hours).map(([day, hours]) => (
                <View key={day} style={styles.hourRow}>
                  <Text style={styles.dayText}>{day}</Text>
                  <Text style={styles.hoursText}>{hours}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Get Directions Button (Phase 2) */}
          <TouchableOpacity
            style={styles.directionsButton}
            onPress={() => {
              // Phase 2: Open Maps app
              console.log('Get directions tapped (Phase 2 feature)');
            }}
          >
            <Text style={styles.directionsButtonText}>Get Directions</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
    </>
  );
}

function hasActiveDietaryPreferences(
  preferences: DietaryPreferences | null
): boolean {
  if (!preferences) return false;

  return (
    preferences.vegetarian ||
    preferences.vegan ||
    preferences.glutenFree ||
    preferences.dairyFree ||
    preferences.nutAllergies ||
    preferences.noBeef ||
    preferences.halal ||
    preferences.kosher
  );
}

function countSafeDishes(
  restaurant: Restaurant,
  preferences: DietaryPreferences | null
): number {
  if (!preferences) return 0;

  let count = 0;

  if (preferences.vegetarian)
    count += restaurant.safeDishes.vegetarian.length;
  if (preferences.vegan) count += restaurant.safeDishes.vegan.length;
  if (preferences.glutenFree)
    count += restaurant.safeDishes.glutenFree.length;
  if (preferences.dairyFree) count += restaurant.safeDishes.dairyFree.length;
  if (preferences.nutAllergies) count += restaurant.safeDishes.nutFree.length;
  if (preferences.noBeef) count += restaurant.safeDishes.noBeef.length;
  if (preferences.halal) count += restaurant.safeDishes.halal.length;
  if (preferences.kosher) count += restaurant.safeDishes.kosher.length;

  return count;
}

function renderSafeDishes(
  restaurant: Restaurant,
  preferences: DietaryPreferences
) {
  const sections = [];

  const prefMap = [
    { key: 'vegetarian', label: 'Vegetarian', array: restaurant.safeDishes.vegetarian },
    { key: 'vegan', label: 'Vegan', array: restaurant.safeDishes.vegan },
    { key: 'glutenFree', label: 'Gluten-Free', array: restaurant.safeDishes.glutenFree },
    { key: 'dairyFree', label: 'Dairy-Free', array: restaurant.safeDishes.dairyFree },
    { key: 'nutAllergies', label: 'Nut-Free', array: restaurant.safeDishes.nutFree },
    { key: 'noBeef', label: 'No Beef', array: restaurant.safeDishes.noBeef },
    { key: 'halal', label: 'Halal', array: restaurant.safeDishes.halal },
    { key: 'kosher', label: 'Kosher', array: restaurant.safeDishes.kosher },
  ];

  prefMap.forEach(({ key, label, array }) => {
    if (preferences[key as keyof DietaryPreferences] && array.length > 0) {
      sections.push(
        <View key={key} style={styles.safeDishSection}>
          <Text style={styles.safeDishLabel}>{label}</Text>
          {array.map((dish) => (
            <View key={dish} style={styles.dishItem}>
              <Text style={styles.checkmark}>✓</Text>
              <Text style={styles.safeDishText}>{dish}</Text>
            </View>
          ))}
        </View>
      );
    }
  });

  return <View>{sections}</View>;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    marginTop: 16,
  },
  heroImage: {
    width: '100%',
    height: 250,
    backgroundColor: '#e0e0e0',
  },
  content: {
    padding: 20,
  },
  headerSection: {
    marginBottom: 24,
  },
  name: {
    fontSize: 28,
    fontWeight: '700' as any,
    color: '#333',
    marginBottom: 12,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  rating: {
    fontSize: 18,
    fontWeight: '600' as any,
    color: '#FFB800',
    marginRight: 8,
  },
  reviews: {
    fontSize: 15,
    color: '#666',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  price: {
    fontSize: 16,
    fontWeight: '600' as any,
    color: '#333',
  },
  separator: {
    width: 1,
    height: 16,
    backgroundColor: '#e0e0e0',
    marginHorizontal: 12,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusOpen: {
    backgroundColor: '#e8f5e9',
  },
  statusClosed: {
    backgroundColor: '#ffebee',
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600' as any,
  },
  statusTextOpen: {
    color: '#2e7d32',
  },
  statusTextClosed: {
    color: '#c62828',
  },
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700' as any,
    color: '#333',
    marginBottom: 12,
  },
  address: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
    marginBottom: 8,
  },
  distance: {
    fontSize: 15,
    color: '#007AFF',
    fontWeight: '600' as any,
  },
  cuisineContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cuisineChip: {
    backgroundColor: '#f0f8ff',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  cuisineText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '600' as any,
  },
  dishItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  dishBullet: {
    fontSize: 16,
    color: '#333',
    marginRight: 12,
    marginTop: 2,
  },
  dishText: {
    fontSize: 16,
    color: '#333',
    flex: 1,
    lineHeight: 24,
  },
  infoBox: {
    backgroundColor: '#f0f8ff',
    padding: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#b3d9ff',
  },
  infoText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  comingSoonBox: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e0e0e0',
    borderStyle: 'dashed',
  },
  comingSoonIcon: {
    fontSize: 40,
    marginBottom: 12,
  },
  comingSoonTitle: {
    fontSize: 18,
    fontWeight: '700' as any,
    color: '#333',
    marginBottom: 8,
  },
  comingSoonText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  safeDishSection: {
    marginBottom: 20,
  },
  safeDishLabel: {
    fontSize: 16,
    fontWeight: '700' as any,
    color: '#007AFF',
    marginBottom: 10,
  },
  checkmark: {
    fontSize: 16,
    color: '#4caf50',
    marginRight: 12,
    marginTop: 2,
  },
  safeDishText: {
    fontSize: 16,
    color: '#333',
    flex: 1,
    lineHeight: 24,
  },
  hourRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  dayText: {
    fontSize: 15,
    color: '#333',
    fontWeight: '600' as any,
  },
  hoursText: {
    fontSize: 15,
    color: '#666',
  },
  directionsButton: {
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 24,
  },
  directionsButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600' as any,
  },
});
