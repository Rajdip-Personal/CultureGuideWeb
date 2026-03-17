/**
 * Restaurants Screen (Redesigned)
 *
 * Two modes:
 * 1. "Today's Route" - Itinerary-based recommendations (curated, context-aware)
 * 2. "Near You Now" - Location-based search (original functionality)
 */

import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Alert,
  TouchableOpacity,
  ScrollView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
import { useLocalSearchParams, router, usePathname } from 'expo-router';
import { Restaurant, DietaryPreferences, EnhancedRestaurant } from '../../../../types';
import { storageService } from '../../../../services/storageService';
import { cities } from '../../../../data/cities';
import * as locationService from '../../../../services/locationService';
import * as restaurantApiService from '../../../../services/restaurantApiService';
import { API_CONFIG } from '../../../../config/api';
import { generateRoutePath } from '../../../../utils/routePathGenerator';
import { getRestaurantRecommendations, getAllMealsRecommendations, reRankForCurrentPosition } from '../../../../services/hybridRecommendationEngine';
import RestaurantCard from '../../../../components/RestaurantCard';
import RestaurantRecommendationCard from '../../../../components/RestaurantRecommendationCard';
import EmptyState from '../../../../components/EmptyState';
import { errorLogger, trackAction, addBreadcrumb } from '../../../../services/errorLogger';

type ViewMode = 'itinerary' | 'nearby';

export default function RestaurantsScreen() {
  const pathname = usePathname();
  console.log('[RestaurantsScreen] Current pathname:', pathname);

  // Extract cityId from pathname: /cities/venice/restaurants -> venice
  const cityId = pathname.split('/')[2];

  console.log('[RestaurantsScreen] Component mounted with cityId:', cityId);

  // View mode state
  const [viewMode, setViewMode] = useState<ViewMode>('itinerary');

  // Itinerary mode state
  const [lunchRecs, setLunchRecs] = useState<EnhancedRestaurant[]>([]);
  const [dinnerRecs, setDinnerRecs] = useState<EnhancedRestaurant[]>([]);
  const [breakfastRecs, setBreakfastRecs] = useState<EnhancedRestaurant[]>([]);
  const [hasItinerary, setHasItinerary] = useState(false);
  const [itineraryLoading, setItineraryLoading] = useState(true);

  // AI generation tracking
  const [generationSource, setGenerationSource] = useState<'manual' | 'cache' | 'ai' | null>(null);
  const [generationCost, setGenerationCost] = useState<number>(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isReRanking, setIsReRanking] = useState(false);
  const [routeSource, setRouteSource] = useState<'osrm' | 'fallback' | null>(null);

  // Nearby mode state (original functionality)
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dietaryPreferences, setDietaryPreferences] = useState<DietaryPreferences | null>(null);
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  const city = cities.find((c) => c.id === cityId);

  useEffect(() => {
    trackAction('restaurants_screen_mounted', { cityId, viewMode });
    addBreadcrumb('navigation', 'Restaurants screen opened', { cityId });
    checkItinerary();
  }, [cityId]);

  useEffect(() => {
    if (viewMode === 'nearby' && restaurants.length === 0) {
      trackAction('switched_to_nearby_mode', { cityId });
      addBreadcrumb('user_action', 'Switched to "Near You Now" tab', { cityId });
      loadNearbyRestaurants();
    }
  }, [viewMode, cityId]);

  async function checkItinerary() {
    if (!cityId) {
      console.log('[RestaurantsScreen] cityId not available yet, skipping...');
      addBreadcrumb('error', 'checkItinerary called without cityId', {}, 'warning');
      return;
    }

    const startTime = Date.now();
    try {
      setItineraryLoading(true);
      const today = new Date().toISOString().split('T')[0];
      console.log('[RestaurantsScreen] Checking for itinerary - date:', today, 'cityId:', cityId);
      addBreadcrumb('data_load', 'Checking for itinerary', { cityId, date: today });

      let itinerary = await storageService.getItinerary(today, cityId);

      // If no itinerary for today, try to find most recent one for this city
      if (!itinerary || itinerary.attractions.length === 0) {
        console.log('[RestaurantsScreen] No itinerary for today, checking for recent itineraries...');
        addBreadcrumb('data_load', 'No itinerary for today, checking recent', { cityId });
        const cityItineraries = await storageService.getAllItineraries(cityId);
        const sortedItineraries = cityItineraries
          .filter(it => it.attractions.length > 0)
          .sort((a, b) => b.updatedAt - a.updatedAt); // Most recent first

        if (sortedItineraries.length > 0) {
          itinerary = sortedItineraries[0];
          console.log('[RestaurantsScreen] Found recent itinerary from', itinerary.date);
          addBreadcrumb('data_load', 'Using recent itinerary', { cityId, date: itinerary.date });
        }
      }

      console.log('[RestaurantsScreen] Itinerary result:', itinerary ? {
        id: itinerary.id,
        date: itinerary.date,
        cityId: itinerary.cityId,
        attractionCount: itinerary.attractions?.length || 0,
        firstAttraction: itinerary.attractions?.[0]?.name,
        hasCoordinates: itinerary.attractions?.[0]?.coordinates ? 'YES' : 'NO'
      } : 'NULL');

      if (itinerary && itinerary.attractions.length > 0) {
        console.log('[RestaurantsScreen] ✅ Found itinerary with', itinerary.attractions.length, 'attractions');
        addBreadcrumb('data_load', 'Itinerary found successfully', {
          cityId,
          attractionCount: itinerary.attractions.length,
          hasCoordinates: !!itinerary.attractions[0]?.coordinates
        });
        setHasItinerary(true);
        await loadItineraryRecommendations();
      } else {
        console.log('[RestaurantsScreen] ❌ No itinerary found or empty attractions array');
        addBreadcrumb('data_load', 'No itinerary found', { cityId }, 'warning');
        setHasItinerary(false);
        // Don't auto-switch - let user see empty state with "Create Itinerary" button
      }
    } catch (error) {
      console.error('[RestaurantsScreen] ❌ Failed to check itinerary:', error);
      await errorLogger.captureError(error as Error, {
        function: 'checkItinerary',
        cityId,
        screen: 'RestaurantsScreen',
      }, 'error');
      setHasItinerary(false);
      // Don't auto-switch on error - let user stay on current tab
    } finally {
      const duration = Date.now() - startTime;
      console.log('[RestaurantsScreen] checkItinerary finally block - setting itineraryLoading = false');
      addBreadcrumb('performance', `checkItinerary completed in ${duration}ms`, {
        cityId,
        duration,
        hasItinerary
      });
      setItineraryLoading(false);
    }
  }

  async function loadItineraryRecommendations() {
    if (!cityId) {
      console.error('[RestaurantsScreen] Cannot load recommendations: cityId is undefined');
      await errorLogger.captureError('loadItineraryRecommendations called without cityId', {
        function: 'loadItineraryRecommendations',
        screen: 'RestaurantsScreen',
      }, 'error');
      return;
    }

    const startTime = Date.now();
    let itinerary: any = null;
    let routePath: any = null;

    try {
      console.log('[RestaurantsScreen] Loading itinerary recommendations with hybrid engine...');
      console.log('[RestaurantsScreen] cityId:', cityId);
      addBreadcrumb('recommendation_engine', 'Starting recommendation load', { cityId });
      setIsGenerating(true);

      const today = new Date().toISOString().split('T')[0];
      itinerary = await storageService.getItinerary(today, cityId);

      // If no itinerary for today, use most recent one for this city
      if (!itinerary || itinerary.attractions.length === 0) {
        addBreadcrumb('data_load', 'No itinerary for today, fetching recent', { cityId });
        const cityItineraries = await storageService.getAllItineraries(cityId);
        const sortedItineraries = cityItineraries
          .filter(it => it.attractions.length > 0)
          .sort((a, b) => b.updatedAt - a.updatedAt);

        if (sortedItineraries.length > 0) {
          itinerary = sortedItineraries[0];
          console.log('[RestaurantsScreen] Using recent itinerary from', itinerary.date);
          addBreadcrumb('data_load', 'Using recent itinerary', { cityId, date: itinerary.date });
        }
      }

      if (!itinerary) {
        addBreadcrumb('error', 'No itinerary found', { cityId }, 'warning');
        setHasItinerary(false);
        setIsGenerating(false);
        return;
      }

      addBreadcrumb('data_load', 'Itinerary loaded', {
        cityId,
        attractionCount: itinerary.attractions.length,
        hasHotel: !!itinerary.hotelLocation,
      });

      // Generate route path (with hotel location if available)
      try {
        routePath = await generateRoutePath(
          itinerary.attractions,
          undefined,  // startLocation (for real-time navigation)
          itinerary.hotelLocation?.coordinates  // hotel location for route start
        );
        console.log('[RestaurantsScreen] Route path generated:', routePath.points.length, 'points', '(source:', routePath.routeSource || 'unknown', ')');
        setRouteSource(routePath.routeSource || null);
        addBreadcrumb('route_generation', 'Route path generated', {
          cityId,
          pointCount: routePath.points.length,
          totalDistance: routePath.totalDistance,
          routeSource: routePath.routeSource,
        });
        if (itinerary.hotelLocation) {
          console.log('[RestaurantsScreen] Using hotel as route start:', itinerary.hotelLocation.name);
        }
      } catch (routeError) {
        await errorLogger.captureError(routeError as Error, {
          function: 'loadItineraryRecommendations',
          step: 'generateRoutePath',
          cityId,
          attractionCount: itinerary.attractions.length,
        }, 'error');
        throw routeError;
      }

      // Get all meals with cross-meal deduplication
      try {
        const result = await getAllMealsRecommendations(cityId, routePath, itinerary.attractions);

        console.log('[RestaurantsScreen] Setting recommendations in state...');
        console.log('  Breakfast count:', result.breakfast.length);
        console.log('  Lunch count:', result.lunch.length);
        console.log('  Dinner count:', result.dinner.length);

        addBreadcrumb('recommendation_engine', 'Recommendations generated', {
          cityId,
          breakfastCount: result.breakfast.length,
          lunchCount: result.lunch.length,
          dinnerCount: result.dinner.length,
          source: result.source,
          cost: result.cost,
        });

        setBreakfastRecs(result.breakfast);
        setLunchRecs(result.lunch);
        setDinnerRecs(result.dinner);
        setGenerationSource(result.source);
        setGenerationCost(result.cost);

        if (result.cost > 0) {
          errorLogger.trackAICost(result.cost, 'recommendation_generation', {
            cityId,
            source: result.source,
            mealCount: 3,
          });
        }

        console.log('[RestaurantsScreen] State updated successfully');
        console.log('[RestaurantsScreen] Recommendations loaded via hybrid engine');
        console.log('  Source:', result.source);
        console.log('  Total cost: $' + result.cost.toFixed(2));

        // Show cost notification if AI was used
        if (result.source === 'ai' && result.cost > 0) {
          Alert.alert(
            '🤖 AI Recommendations Generated',
            `Fresh recommendations generated with AI for $${result.cost.toFixed(2)}. These will be cached for 7 days to help other travelers visiting ${city?.name || 'this city'}.`,
            [{ text: 'Got it' }]
          );
        }
      } catch (recError) {
        await errorLogger.captureError(recError as Error, {
          function: 'loadItineraryRecommendations',
          step: 'getAllMealsRecommendations',
          cityId,
          routePointCount: routePath?.points.length,
          attractionCount: itinerary?.attractions.length,
        }, 'error');
        throw recError;
      }
    } catch (error: any) {
      console.error('[RestaurantsScreen] Failed to load recommendations:', error);

      // Capture detailed error
      await errorLogger.captureError(error, {
        function: 'loadItineraryRecommendations',
        cityId,
        screen: 'RestaurantsScreen',
        hasItinerary: !!itinerary,
        attractionCount: itinerary?.attractions?.length || 0,
        hasRoutePath: !!routePath,
        routePointCount: routePath?.points?.length || 0,
        errorName: error?.name,
        errorMessage: error?.message,
        errorStack: error?.stack,
      }, 'error');

      Alert.alert('Error', `Failed to load recommendations: ${error.message || 'Unknown error'}. The error has been logged for investigation.`);
      // Don't auto-switch - let user decide what to do
    } finally {
      const duration = Date.now() - startTime;
      console.log('[RestaurantsScreen] loadItineraryRecommendations finally block - setting isGenerating = false');
      addBreadcrumb('performance', `loadItineraryRecommendations completed in ${duration}ms`, {
        cityId,
        duration,
        success: breakfastRecs.length > 0 || lunchRecs.length > 0 || dinnerRecs.length > 0,
      });
      setIsGenerating(false);
    }
  }

  async function loadNearbyRestaurants() {
    if (!cityId) {
      console.error('[RestaurantsScreen] Cannot load nearby restaurants: cityId is undefined');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      console.log('Loading nearby restaurants for city:', cityId);

      // 1. Load dietary preferences
      const prefs = await storageService.getDietaryPreferences();
      setDietaryPreferences(prefs);

      // 2. Request location permission and get location
      const hasPermission = await locationService.requestLocationPermission();
      let location = null;

      if (hasPermission) {
        location = await locationService.getCurrentLocation();
      }

      if (!location) {
        // Fallback to city center
        if (city) {
          location = {
            coords: {
              latitude: city.coordinates.latitude,
              longitude: city.coordinates.longitude
            },
            timestamp: Date.now()
          };

          if (!hasPermission) {
            setError('Location permission denied. Showing restaurants near city center.');
          } else {
            setError('Unable to get your location. Using city center.');
          }
        } else {
          throw new Error('City not found');
        }
      }

      setUserLocation(location.coords);

      // 3. Check cache
      const cached = await storageService.getCachedRestaurantsWithLocation(cityId, location.coords);

      if (cached) {
        console.log(`Using cached restaurants (${cached.length} items)`);
        const filtered = applyFilters(cached);
        setRestaurants(filtered);
        setIsLoading(false);
        return;
      }

      // 4. Fetch from API
      const results = await restaurantApiService.searchNearbyRestaurants({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        radius: API_CONFIG.SEARCH_RADIUS_METERS,
        cityId
      });

      // 5. Filter and sort
      const filtered = applyFilters(results);
      const withDistances = filtered.map((restaurant) => ({
        ...restaurant,
        distance: locationService.calculateDistance(
          location.coords.latitude,
          location.coords.longitude,
          restaurant.coordinates.latitude,
          restaurant.coordinates.longitude
        )
      }));

      const sorted = withDistances.sort((a, b) => (a.distance || 0) - (b.distance || 0));

      // 6. Cache results
      await storageService.cacheRestaurantsWithLocation(cityId, sorted, location.coords);
      setRestaurants(sorted);
    } catch (err: any) {
      console.error('Load nearby restaurants error:', err);
      setError(err.message || 'Failed to load restaurants');

      // Try to show cached data
      const cached = await storageService.getCachedRestaurants(cityId);
      if (cached) {
        setRestaurants(cached);
        setError(`${err.message || 'Error'}. Showing cached data.`);
      }
    } finally {
      setIsLoading(false);
    }
  }

  function applyFilters(restaurantList: Restaurant[]): Restaurant[] {
    return restaurantList.filter((restaurant) => {
      if (restaurant.rating < API_CONFIG.MIN_RATING) return false;
      if (restaurant.reviewCount < API_CONFIG.MIN_REVIEW_COUNT) return false;
      return true;
    });
  }

  async function handleRefresh() {
    setIsRefreshing(true);

    if (viewMode === 'itinerary') {
      await loadItineraryRecommendations();
    } else {
      await storageService.clearCaches();
      await loadNearbyRestaurants();
    }

    setIsRefreshing(false);
  }

  function handleCreateItinerary() {
    router.push(`/cities/${cityId}/itinerary`);
  }

  async function handleRunningLate() {
    try {
      setIsReRanking(true);

      // Get current location
      const hasPermission = await locationService.requestLocationPermission();
      if (!hasPermission) {
        Alert.alert('Location Required', 'Please enable location services to use "I\'m running late" feature.');
        setIsReRanking(false);
        return;
      }

      const location = await locationService.getCurrentLocation();
      if (!location) {
        Alert.alert('Location Error', 'Unable to get your current location.');
        setIsReRanking(false);
        return;
      }

      const currentTime = new Date();

      // Re-rank all recommendations based on current position
      const [reRankedBreakfast, reRankedLunch, reRankedDinner] = await Promise.all([
        breakfastRecs.length > 0
          ? reRankForCurrentPosition(breakfastRecs, location.coords, currentTime)
          : Promise.resolve([]),
        lunchRecs.length > 0
          ? reRankForCurrentPosition(lunchRecs, location.coords, currentTime)
          : Promise.resolve([]),
        dinnerRecs.length > 0
          ? reRankForCurrentPosition(dinnerRecs, location.coords, currentTime)
          : Promise.resolve([])
      ]);

      setBreakfastRecs(reRankedBreakfast);
      setLunchRecs(reRankedLunch);
      setDinnerRecs(reRankedDinner);

      Alert.alert(
        '✅ Recommendations Updated',
        'Restaurant recommendations have been re-ranked based on your current location. No additional costs incurred.',
        [{ text: 'Got it' }]
      );

      console.log('[RestaurantsScreen] Re-ranking complete (no API calls, $0 cost)');
    } catch (error: any) {
      console.error('[RestaurantsScreen] Failed to re-rank:', error);
      Alert.alert('Error', 'Failed to update recommendations based on your location.');
    } finally {
      setIsReRanking(false);
    }
  }

  async function handleClearCache() {
    try {
      const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;

      // Get all keys
      const allKeys = await AsyncStorage.getAllKeys();
      const cacheKeys = allKeys.filter(k => k.includes(`ai_cache:${cityId}`));

      console.log(`[RestaurantsScreen] Clearing ${cacheKeys.length} cache keys for ${cityId}`);

      // Clear cache
      await AsyncStorage.multiRemove(cacheKeys);

      Alert.alert(
        '🔄 Cache Cleared',
        `Cleared ${cacheKeys.length} cached items for ${cityId}. Pull down to regenerate with new route progression logic.`,
        [
          {
            text: 'Regenerate Now',
            onPress: async () => {
              await handleRefresh();
            }
          },
          { text: 'Later' }
        ]
      );
    } catch (error: any) {
      console.error('[RestaurantsScreen] Failed to clear cache:', error);
      Alert.alert('Error', 'Failed to clear cache.');
    }
  }

  // Tab bar
  function renderTabBar() {
    return (
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, viewMode === 'itinerary' && styles.tabActive]}
          onPress={() => setViewMode('itinerary')}
          activeOpacity={0.7}
        >
          <Text style={[styles.tabText, viewMode === 'itinerary' && styles.tabTextActive]}>
            Today's Route
          </Text>
          {!hasItinerary && <Text style={styles.tabBadge}>!</Text>}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, viewMode === 'nearby' && styles.tabActive]}
          onPress={() => setViewMode('nearby')}
          activeOpacity={0.7}
        >
          <Text style={[styles.tabText, viewMode === 'nearby' && styles.tabTextActive]}>
            Near You Now
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Itinerary mode view
  function renderItineraryMode() {
    if (itineraryLoading || isGenerating) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>
            {isGenerating ? 'Generating recommendations...' : 'Loading recommendations...'}
          </Text>
          {isGenerating && (
            <Text style={styles.loadingSubtext}>
              This may take 30-60 seconds if using AI generation
            </Text>
          )}
        </View>
      );
    }

    if (!hasItinerary) {
      return (
        <EmptyState
          icon="📅"
          title="No Itinerary for Today"
          message="Create your daily itinerary to get personalized restaurant recommendations along your route."
          actionLabel="Create Itinerary"
          onActionPress={handleCreateItinerary}
        />
      );
    }

    const hasRecommendations = lunchRecs.length > 0 || dinnerRecs.length > 0 || breakfastRecs.length > 0;

    if (!hasRecommendations) {
      return (
        <EmptyState
          icon="🍽️"
          title="No Recommendations Yet"
          message="Refresh to load restaurant recommendations for your route."
          actionLabel="Refresh"
          onActionPress={handleRefresh}
        />
      );
    }

    return (
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor="#007AFF" />
        }
      >
        {/* Route quality warning */}
        {routeSource === 'fallback' && (
          <View style={styles.routeWarningBanner}>
            <Text style={styles.routeWarningText}>
              Route data limited — recommendations may be less precise
            </Text>
          </View>
        )}

        {/* Source/Cost Badge */}
        {generationSource && (
          <View style={styles.sourceBanner}>
            {generationSource === 'manual' && (
              <>
                <Text style={styles.sourceBadge}>✨ CURATED</Text>
                <Text style={styles.sourceText}>Hand-picked restaurants • Free</Text>
              </>
            )}
            {generationSource === 'cache' && (
              <>
                <Text style={styles.sourceBadge}>📦 CACHED</Text>
                <Text style={styles.sourceText}>Shared recommendations • Free</Text>
              </>
            )}
            {generationSource === 'ai' && (
              <>
                <Text style={styles.sourceBadge}>🤖 AI GENERATED</Text>
                <Text style={styles.sourceText}>
                  Fresh recommendations • ${generationCost.toFixed(2)}
                </Text>
              </>
            )}
          </View>
        )}

        {/* "I'm Running Late" Button */}
        {hasRecommendations && (
          <View style={styles.runningLateContainer}>
            <TouchableOpacity
              style={[styles.runningLateButton, isReRanking && styles.runningLateButtonDisabled]}
              onPress={handleRunningLate}
              disabled={isReRanking}
            >
              {isReRanking ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Text style={styles.runningLateIcon}>⏰</Text>
                  <Text style={styles.runningLateText}>I'm Running Late</Text>
                </>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.debugButton]}
              onPress={handleClearCache}
            >
              <Text style={styles.debugButtonText}>🔄 Clear Cache & Regenerate</Text>
            </TouchableOpacity>
            <Text style={styles.runningLateSubtext}>
              Re-rank restaurants based on your current location (free)
            </Text>
          </View>
        )}

        {breakfastRecs.length > 0 && (
          <View style={styles.mealSection}>
            <Text style={styles.mealTitle}>☀️ Breakfast</Text>
            {breakfastRecs.map((rec) => (
              <RestaurantRecommendationCard
                key={rec.id}
                recommendation={rec}
                cityId={cityId}
              />
            ))}
          </View>
        )}

        {lunchRecs.length > 0 && (
          <View style={styles.mealSection}>
            <Text style={styles.mealTitle}>🍽️ Lunch</Text>
            {lunchRecs.map((rec) => (
              <RestaurantRecommendationCard
                key={rec.id}
                recommendation={rec}
                cityId={cityId}
              />
            ))}
          </View>
        )}

        {dinnerRecs.length > 0 && (
          <View style={styles.mealSection}>
            <Text style={styles.mealTitle}>🌙 Dinner</Text>
            {dinnerRecs.map((rec) => (
              <RestaurantRecommendationCard
                key={rec.id}
                recommendation={rec}
                cityId={cityId}
              />
            ))}
          </View>
        )}

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            💡 Tip: These recommendations are based on your daily route and filtered for authenticity.
          </Text>
        </View>
      </ScrollView>
    );
  }

  // Nearby mode view (original)
  function renderNearbyMode() {
    if (isLoading && !isRefreshing) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Finding restaurants near you...</Text>
        </View>
      );
    }

    if (!isLoading && restaurants.length === 0 && !error) {
      return (
        <EmptyState
          icon="🍽️"
          title="No restaurants found"
          message={`No restaurants with 4.2+ rating and 100+ reviews found within ${
            API_CONFIG.SEARCH_RADIUS_METERS / 1000
          }km.`}
          actionLabel="Refresh"
          onActionPress={handleRefresh}
        />
      );
    }

    if (error && restaurants.length === 0) {
      return (
        <EmptyState
          icon="⚠️"
          title="Unable to load restaurants"
          message={error}
          actionLabel="Try Again"
          onActionPress={loadNearbyRestaurants}
        />
      );
    }

    return (
      <>
        {error && (
          <View style={styles.warningBanner}>
            <Text style={styles.warningText}>⚠️ {error}</Text>
          </View>
        )}

        <FlatList
          data={restaurants}
          renderItem={({ item }) => (
            <RestaurantCard
              restaurant={item}
              userPreferences={dietaryPreferences || {
                vegetarian: false,
                vegan: false,
                glutenFree: false,
                dairyFree: false,
                nutAllergies: false,
                noBeef: false,
                halal: false,
                kosher: false,
                otherAllergies: ''
              }}
              onPress={() => router.push(`/cities/${cityId}/restaurants/${item.id}` as any)}
            />
          )}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor="#007AFF" />
          }
          ListHeaderComponent={
            <View style={styles.listHeader}>
              <Text style={styles.resultsCount}>
                {restaurants.length} restaurant{restaurants.length !== 1 ? 's' : ''} found
              </Text>
              <Text style={styles.resultsSubtext}>
                Within {API_CONFIG.SEARCH_RADIUS_METERS / 1000}km • 4.2+ rating • 100+ reviews
              </Text>
            </View>
          }
          // Performance optimizations
          removeClippedSubviews={true}
          maxToRenderPerBatch={5}
          updateCellsBatchingPeriod={50}
          initialNumToRender={3}
          windowSize={5}
        />
      </>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Restaurants</Text>
        <Text style={styles.subtitle}>{city?.name || ''}</Text>
      </View>

      {renderTabBar()}

      {viewMode === 'itinerary' ? renderItineraryMode() : renderNearbyMode()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5'
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0'
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
    color: '#333'
  },
  subtitle: {
    fontSize: 16,
    color: '#666'
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0'
  },
  tab: {
    flex: 1,
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative'
  },
  tabActive: {
    borderBottomWidth: 4,
    borderBottomColor: '#007AFF'
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#999'
  },
  tabTextActive: {
    color: '#007AFF'
  },
  tabBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#FF3B30',
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: 'hidden'
  },
  scrollView: {
    flex: 1
  },
  mealSection: {
    padding: 16
  },
  mealTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    marginBottom: 12
  },
  footer: {
    padding: 20,
    alignItems: 'center'
  },
  footerText: {
    fontSize: 13,
    color: '#999',
    textAlign: 'center',
    lineHeight: 18
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40
  },
  loadingText: {
    fontSize: 16,
    color: '#333',
    marginTop: 16,
    fontWeight: '600'
  },
  loadingSubtext: {
    fontSize: 13,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 40
  },
  routeWarningBanner: {
    backgroundColor: '#FFF3CD',
    padding: 12,
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 4,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#FF9500',
  },
  routeWarningText: {
    fontSize: 13,
    color: '#856404',
    lineHeight: 18,
  },
  sourceBanner: {
    backgroundColor: '#f8f9fa',
    padding: 14,
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  sourceBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: '#007AFF',
    letterSpacing: 0.5,
    marginRight: 12
  },
  sourceText: {
    fontSize: 13,
    color: '#666',
    flex: 1
  },
  runningLateContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 8
  },
  runningLateButton: {
    backgroundColor: '#FF9500',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  runningLateButtonDisabled: {
    backgroundColor: '#ccc'
  },
  runningLateIcon: {
    fontSize: 18,
    marginRight: 8
  },
  runningLateText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff'
  },
  runningLateSubtext: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginTop: 8
  },
  debugButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginTop: 10,
    alignItems: 'center'
  },
  debugButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff'
  },
  warningBanner: {
    backgroundColor: '#fff3cd',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#ffc107'
  },
  warningText: {
    fontSize: 13,
    color: '#856404',
    textAlign: 'center'
  },
  listHeader: {
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0'
  },
  resultsCount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4
  },
  resultsSubtext: {
    fontSize: 13,
    color: '#666'
  }
});
