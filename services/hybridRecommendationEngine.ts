/**
 * Hybrid Recommendation Engine
 *
 * 3-Tier system: Manual → Cache → AI
 * - Manual: Curated restaurants (instant, free, best quality)
 * - Cache: Previously generated AI results (instant, free, shared)
 * - AI: Generate fresh recommendations (30 sec, $1, works anywhere)
 */

import { EnhancedRestaurant, RoutePath, ItineraryAttraction, Restaurant } from '../types';
import { searchRestaurantsAlongRoute, getRestaurantReviews } from './restaurantApiService';
import { extractInsightsFromReviews, batchExtractInsights } from './aiReviewAnalyzer';
import { rankRestaurantsForMeal } from '../utils/recommendationRanker';
import { storageService } from './storageService';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Main orchestrator: Manual → Cache → AI
 */
export async function getRestaurantRecommendations(
  cityId: string,
  routePath: RoutePath,
  attractions: ItineraryAttraction[],
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack'
): Promise<{
  recommendations: EnhancedRestaurant[];
  source: 'manual' | 'cache' | 'ai';
  cost: number;
  cacheHit: boolean;
}> {

  console.log(`[HybridEngine] Getting ${mealType} recommendations for ${cityId}`);

  // Tier 1: Check manual curation
  const manualData = await getManualRestaurants(cityId);
  if (manualData && manualData.length >= 10) {
    console.log(`[HybridEngine] Using manual curation (${manualData.length} restaurants)`);

    // Dynamic count: breakfast is lighter (3-4 items), lunch/dinner get 5
    const maxCount = mealType === 'breakfast' ? 3 : 5;

    const ranked = rankRestaurantsForMeal(
      manualData,
      mealType,
      routePath,
      attractions,
      new Date(),
      cityId,
      maxCount
    );

    return {
      recommendations: ranked,
      source: 'manual',
      cost: 0,
      cacheHit: false
    };
  } else if (manualData && manualData.length < 10) {
    // Manual file exists but insufficient data (<10 restaurants) - use AI
    console.log(`[HybridEngine] Manual data insufficient (${manualData.length} restaurants), will check cache → AI`);
  }

  // Tier 2: Check cache
  const routeHash = generateRouteHash(routePath);
  const cached = await getCachedRecommendations(cityId, routeHash, mealType);
  if (cached) {
    console.log(`[HybridEngine] Using cached data (saved $${cached.savedCost.toFixed(2)})`);

    return {
      recommendations: cached.recommendations,
      source: 'cache',
      cost: 0,
      cacheHit: true
    };
  }

  // Tier 3: Generate with AI
  console.log(`[HybridEngine] Generating with AI (will cost ~$0.40, optimized)`);
  const aiResult = await generateWithAI(cityId, routePath, attractions, mealType);

  // Cache for 7 days ONLY if we got results (don't cache failures/empty results)
  if (aiResult.recommendations.length > 0) {
    await cacheRecommendations(cityId, routeHash, mealType, aiResult.recommendations, aiResult.cost);
    console.log(`[HybridEngine] Cached ${aiResult.recommendations.length} recommendations`);
  } else {
    console.warn(`[HybridEngine] NOT caching - no recommendations found (likely API error)`);
  }

  return {
    recommendations: aiResult.recommendations,
    source: 'ai',
    cost: aiResult.cost,
    cacheHit: false
  };
}

/**
 * Get manual restaurant data for a city
 */
async function getManualRestaurants(cityId: string): Promise<EnhancedRestaurant[] | null> {
  const cityName = cityId.toLowerCase();

  // Check for manually curated data
  if (cityName === 'rome' || cityName.includes('rome')) {
    // Lazy import to avoid loading all data upfront
    const { getRomeRestaurants } = await import('../data/restaurants/rome');
    return getRomeRestaurants();
  }

  if (cityName === 'venice' || cityName.includes('venice')) {
    const { getVeniceRestaurants } = await import('../data/restaurants/venice');
    return getVeniceRestaurants();
  }

  if (cityName === 'paris' || cityName.includes('paris')) {
    const { getParisRestaurants } = await import('../data/restaurants/paris');
    return getParisRestaurants();
  }

  // No manual data available, will fall through to cache/AI
  return null;
}

/**
 * Generate recommendations using AI
 * Cost: ~$0.60 per city/route combination
 *
 * @param count - Number of restaurants to generate (default: 30 for cross-meal deduplication)
 */
async function generateWithAI(
  cityId: string,
  routePath: RoutePath,
  attractions: ItineraryAttraction[],
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack',
  count: number = 30
): Promise<{
  recommendations: EnhancedRestaurant[];
  cost: number;
}> {

  let totalCost = 0;

  // Step 1: Discover restaurants along route
  console.log('[AI] Step 1: Discovering restaurants along route...');
  const restaurants = await searchRestaurantsAlongRoute(routePath, cityId, 300);
  console.log(`[AI] Found ${restaurants.length} restaurants along route`);
  totalCost += 0.20; // ~10 search requests × $0.02

  // Step 2: Select top restaurants by rating (fetch more for cross-meal deduplication)
  const topRestaurants = restaurants
    .filter(r => r.rating >= 4.0 && r.reviewCount >= 100)
    .sort((a, b) => b.rating - a.rating)
    .slice(0, count); // Default 30 to have enough for breakfast (5) + lunch (5) + dinner (5) after dedup

  console.log(`[AI] Step 2: Selected top ${topRestaurants.length} restaurants (optimized for speed + cost)`);

  if (topRestaurants.length === 0) {
    console.warn('[AI] No restaurants found meeting criteria!');
    return { recommendations: [], cost: totalCost };
  }

  // Step 3: Fetch reviews for top restaurants
  console.log('[AI] Step 3: Fetching reviews...');
  const restaurantsWithReviews = await Promise.all(
    topRestaurants.map(async (r) => {
      if (!r.placeId) {
        return { ...r, reviews: [], editorialSummary: undefined };
      }

      try {
        const { reviews, editorialSummary } = await getRestaurantReviews(r.placeId);
        return { ...r, reviews, editorialSummary };
      } catch (error) {
        console.error(`[AI] Failed to fetch reviews for ${r.name}:`, error);
        return { ...r, reviews: [], editorialSummary: undefined };
      }
    })
  );
  totalCost += topRestaurants.length * 0.017; // Google Places API cost

  // Step 4: Extract insights with AI
  console.log('[AI] Step 4: Extracting insights with AI...');
  const insights = await batchExtractInsights(
    restaurantsWithReviews.map(r => ({
      name: r.name,
      reviews: r.reviews.length > 0 ? r.reviews : [
        // Fallback mock review if no reviews fetched
        {
          text: `Great restaurant with good food and service. Rating: ${r.rating} stars based on ${r.reviewCount} reviews.`,
          rating: r.rating,
          time: Date.now(),
          author_name: 'Aggregated Reviews'
        }
      ],
      editorialSummary: r.editorialSummary
    }))
  );
  totalCost += topRestaurants.length * 0.0002; // AI extraction cost

  console.log(`[AI] Step 4: Extracted insights for ${insights.length} restaurants`);

  // Step 5: Merge insights with restaurants
  const enhanced: EnhancedRestaurant[] = topRestaurants.map((r, i) => ({
    ...r,
    insights: insights[i],
    contextScore: 0, // Will be calculated by ranker
    routeContext: {
      position: 'between' as const,
      nearbyAttraction: '',
      walkTime: 0,
      routeFit: ''
    }
  }));

  // Step 6: Rank and return (dynamic count: breakfast gets 3, others get 5)
  console.log('[AI] Step 5: Ranking restaurants...');
  const maxCount = mealType === 'breakfast' ? 3 : 5;
  const ranked = rankRestaurantsForMeal(
    enhanced,
    mealType,
    routePath,
    attractions,
    new Date(),
    cityId,
    maxCount
  );

  console.log(`[AI] Complete! Generated ${ranked.length} recommendations for $${totalCost.toFixed(2)}`);

  return {
    recommendations: ranked,
    cost: totalCost
  };
}

/**
 * Generate unique hash for route (for caching)
 */
function generateRouteHash(routePath: RoutePath): string {
  const coords = routePath.points
    .slice(0, 5) // Only use first 5 points for hash (enough uniqueness)
    .map(p =>
      `${p.coordinates.latitude.toFixed(3)},${p.coordinates.longitude.toFixed(3)}`
    )
    .join('|');

  // Simple hash function
  let hash = 0;
  for (let i = 0; i < coords.length; i++) {
    const char = coords.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }

  return Math.abs(hash).toString(36);
}

/**
 * Cache recommendations for 7 days
 */
async function cacheRecommendations(
  cityId: string,
  routeHash: string,
  mealType: string,
  recommendations: EnhancedRestaurant[],
  cost: number
): Promise<void> {
  const cacheKey = `@culture_guide:ai_cache:${cityId}:${routeHash}:${mealType}`;

  const cacheData = {
    cityId,
    routeHash,
    mealType,
    recommendations,
    generatedAt: Date.now(),
    expiresAt: Date.now() + (7 * 24 * 60 * 60 * 1000), // 7 days
    cost
  };

  await storageService.setItem(cacheKey, JSON.stringify(cacheData));
  console.log(`[Cache] Stored recommendations for ${cityId}:${mealType} (expires in 7 days)`);
}

/**
 * Get cached recommendations if not expired
 */
async function getCachedRecommendations(
  cityId: string,
  routeHash: string,
  mealType: string
): Promise<{ recommendations: EnhancedRestaurant[]; savedCost: number } | null> {
  const cacheKey = `@culture_guide:ai_cache:${cityId}:${routeHash}:${mealType}`;

  const cached = await storageService.getItem(cacheKey);
  if (!cached) {
    console.log('[Cache] Miss - no cached data');
    return null;
  }

  try {
    const data = JSON.parse(cached);

    // Check expiration
    if (Date.now() > data.expiresAt) {
      console.log('[Cache] Expired - deleting');
      await storageService.setItem(cacheKey, ''); // Delete
      return null;
    }

    // Validate cached data - if empty, invalidate cache (likely from previous API failure)
    if (!data.recommendations || data.recommendations.length === 0) {
      console.warn('[Cache] Invalid - empty recommendations (likely from API failure), deleting cache');
      await storageService.setItem(cacheKey, ''); // Delete
      return null;
    }

    console.log('[Cache] Hit - using cached data');
    return {
      recommendations: data.recommendations,
      savedCost: data.cost
    };
  } catch (error) {
    console.error('[Cache] Error parsing cached data:', error);
    return null;
  }
}

/**
 * Smart re-ranking when user is running late
 * This does NOT call any APIs - just re-sorts existing data
 * Cost: $0
 */
export async function reRankForCurrentPosition(
  recommendations: EnhancedRestaurant[],
  currentLocation: { latitude: number; longitude: number },
  currentTime: Date
): Promise<EnhancedRestaurant[]> {
  console.log('[HybridEngine] Re-ranking for current position (no API calls)');

  // Recalculate context scores based on new position/time
  const reRanked = recommendations.map(rec => {
    // Calculate distance from current location
    const distance = calculateDistance(
      currentLocation,
      rec.coordinates
    );

    // Calculate walk time (assuming 5 km/h walking speed)
    const walkTime = Math.round((distance / 1000) * 12); // minutes

    // Adjust context score based on new distance
    let adjustedScore = rec.contextScore;

    // Penalize if too far away
    if (walkTime > 15) {
      adjustedScore -= 20;
    } else if (walkTime <= 5) {
      adjustedScore += 10; // Bonus for being very close
    }

    // Update route context
    const updatedRouteContext = {
      ...rec.routeContext,
      walkTime,
      routeFit: `${walkTime} min walk from current location`
    };

    return {
      ...rec,
      contextScore: adjustedScore,
      routeContext: updatedRouteContext
    };
  });

  // Sort by adjusted score
  return reRanked.sort((a, b) => b.contextScore - a.contextScore);
}

/**
 * Calculate distance between two coordinates (Haversine formula)
 * Returns distance in meters
 */
function calculateDistance(
  coord1: { latitude: number; longitude: number },
  coord2: { latitude: number; longitude: number }
): number {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (coord1.latitude * Math.PI) / 180;
  const φ2 = (coord2.latitude * Math.PI) / 180;
  const Δφ = ((coord2.latitude - coord1.latitude) * Math.PI) / 180;
  const Δλ = ((coord2.longitude - coord1.longitude) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
}

/**
 * Get all meal recommendations with cross-meal deduplication
 * Prevents same restaurants from appearing in multiple meals
 *
 * SMART CACHE HANDLING:
 * - If any meal section is empty (from cache or after deduplication), generate AI for that meal immediately
 * - If cache doesn't match route, generate AI for the new route
 * - No manual reload required
 */
export async function getAllMealsRecommendations(
  cityId: string,
  routePath: RoutePath,
  attractions: ItineraryAttraction[]
): Promise<{
  breakfast: EnhancedRestaurant[];
  lunch: EnhancedRestaurant[];
  dinner: EnhancedRestaurant[];
  source: 'manual' | 'cache' | 'ai';
  cost: number;
}> {
  console.log('[HybridEngine] Getting all meals with cross-meal deduplication');

  let totalCost = 0;
  let overallSource: 'manual' | 'cache' | 'ai' = 'manual';
  const usedRestaurantIds = new Set<string>();
  const routeHash = generateRouteHash(routePath);

  // ==================== FIRST PASS: Try cache/manual ====================
  let breakfastResult = await getRestaurantRecommendations(cityId, routePath, attractions, 'breakfast');
  let lunchResult = await getRestaurantRecommendations(cityId, routePath, attractions, 'lunch');
  let dinnerResult = await getRestaurantRecommendations(cityId, routePath, attractions, 'dinner');

  let breakfast = breakfastResult.recommendations;
  let lunch = lunchResult.recommendations;
  let dinner = dinnerResult.recommendations;

  totalCost += breakfastResult.cost + lunchResult.cost + dinnerResult.cost;

  // Track breakfast restaurants
  breakfast.forEach(r => usedRestaurantIds.add(r.id));

  // Apply deduplication to lunch and dinner
  lunch = lunch.filter(r => !usedRestaurantIds.has(r.id));
  lunch.forEach(r => usedRestaurantIds.add(r.id));

  dinner = dinner.filter(r => !usedRestaurantIds.has(r.id));

  console.log(`[HybridEngine] First pass: breakfast=${breakfast.length}, lunch=${lunch.length}, dinner=${dinner.length}`);

  // ==================== SECOND PASS: Generate AI for all empty meals at once ====================
  const emptyMeals: Array<'breakfast' | 'lunch' | 'dinner'> = [];
  if (breakfast.length === 0) emptyMeals.push('breakfast');
  if (lunch.length === 0) emptyMeals.push('lunch');
  if (dinner.length === 0) emptyMeals.push('dinner');

  if (emptyMeals.length > 0) {
    console.warn(`[HybridEngine] Empty meals detected: ${emptyMeals.join(', ')} - generating AI for all at once`);

    // Clear cache for all empty meals
    for (const meal of emptyMeals) {
      const cacheKey = `@culture_guide:ai_cache:${cityId}:${routeHash}:${meal}`;
      await AsyncStorage.removeItem(cacheKey);
    }

    // Generate AI with enough restaurants for all meals (10 per meal to ensure variety after dedup)
    const restaurantCount = emptyMeals.length * 10;
    console.log(`[HybridEngine] Generating ${restaurantCount} restaurants for ${emptyMeals.length} meals`);

    const aiResult = await generateWithAI(cityId, routePath, attractions, 'lunch', restaurantCount);
    totalCost += aiResult.cost;
    overallSource = 'ai';

    // Get all AI-generated restaurants
    let allRestaurants = aiResult.recommendations;

    // Apply existing deduplication (remove already-used restaurants from breakfast)
    allRestaurants = allRestaurants.filter(r => !usedRestaurantIds.has(r.id));

    console.log(`[HybridEngine] AI generated ${allRestaurants.length} unique restaurants after dedup`);

    // Rank and distribute restaurants across empty meals
    const maxPerMeal = Math.ceil(allRestaurants.length / emptyMeals.length);

    for (const meal of emptyMeals) {
      // Rank for this specific meal type
      const ranked = rankRestaurantsForMeal(
        allRestaurants,
        meal,
        routePath,
        attractions,
        new Date(),
        cityId,
        meal === 'breakfast' ? 3 : 5
      );

      // Assign to the meal
      if (meal === 'breakfast') {
        breakfast = ranked;
        breakfast.forEach(r => usedRestaurantIds.add(r.id));
      } else if (meal === 'lunch') {
        lunch = ranked;
        lunch.forEach(r => usedRestaurantIds.add(r.id));
      } else if (meal === 'dinner') {
        dinner = ranked;
      }

      // Remove assigned restaurants from pool for next meal
      allRestaurants = allRestaurants.filter(r => !ranked.find(rr => rr.id === r.id));

      // Cache the results
      if (ranked.length > 0) {
        await cacheRecommendations(cityId, routeHash, meal, ranked, aiResult.cost / emptyMeals.length);
      }

      console.log(`[HybridEngine] Assigned ${ranked.length} restaurants to ${meal}`);
    }
  } else {
    // Update source priority from first pass
    if (breakfastResult.source === 'ai' || lunchResult.source === 'ai' || dinnerResult.source === 'ai') {
      overallSource = 'ai';
    } else if (breakfastResult.source === 'cache' || lunchResult.source === 'cache' || dinnerResult.source === 'cache') {
      overallSource = 'cache';
    }
  }

  console.log(`[HybridEngine] Final: breakfast=${breakfast.length}, lunch=${lunch.length}, dinner=${dinner.length}`);
  console.log(`[HybridEngine] Total cost: $${totalCost.toFixed(2)}, source: ${overallSource}`);

  return {
    breakfast,
    lunch,
    dinner,
    source: overallSource,
    cost: totalCost
  };
}
