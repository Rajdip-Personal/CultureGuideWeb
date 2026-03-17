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
import { rankRestaurantsForMeal, evaluateRecommendationQuality, SCORING_VERSION } from '../utils/recommendationRanker';
import { storageService } from './storageService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { detectRoutingProfile } from '../utils/routingProfileDetector';
import { getMealTimeContext, getMealTimeWarning } from '../utils/mealTimeResolver';
import { API_CONFIG } from '../config/api';
import { validateAIGeneratedRestaurants } from './aiDataValidator';
import { errorLogger, addBreadcrumb, trackPerformance } from './errorLogger';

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
  source: 'manual' | 'cache' | 'ai' | 'stale_cache';
  cost: number;
  cacheHit: boolean;
  staleCacheWarning?: string;
  offlineError?: string;
}> {
  const startTime = Date.now();

  try {
    console.log(`[HybridEngine] Getting ${mealType} recommendations for ${cityId}`);
    addBreadcrumb('recommendation_engine', `Getting ${mealType} recommendations`, {
      cityId,
      mealType,
      attractionCount: attractions.length,
      routePoints: routePath.points.length,
    });

    // IMPROVEMENT 1: Real-time meal time awareness
    const mealTimeContext = getMealTimeContext(new Date());
    const { meal: activeMeal, urgency } = mealTimeContext.activeMeal;
    console.log(`[HybridEngine] Active meal=${activeMeal} urgency=${urgency} time=${new Date().toLocaleTimeString('en-US', { hour12: false })}`);

    // NEW: Detect routing profile for this city
    const profile = await detectRoutingProfile(cityId, attractions);
    console.log(`[HybridEngine] Using routing profile: ${profile.corridorMeters}m corridor (${profile.reason})`);
    addBreadcrumb('routing', 'Routing profile detected', {
      cityId,
      corridorMeters: profile.corridorMeters,
      cityWalkMultiplier: profile.cityWalkMultiplier,
      reason: profile.reason,
    });

    // Tier 1: Check manual curation
    const manualData = await getManualRestaurants(cityId);
    addBreadcrumb('recommendation_tier', 'Tier 1: Checking manual curation', {
      cityId,
      mealType,
      manualRestaurantCount: manualData?.length || 0,
    });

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
      maxCount,
      profile.cityWalkMultiplier  // IMPROVEMENT 3: Apply city-specific walk time multiplier
    );

    // Evaluate manual recommendations quality
    const quality = evaluateRecommendationQuality(ranked);
    console.log(`[HybridEngine] Manual data quality:`, quality);

      if (quality.isGoodQuality) {
        // Attach time warnings if meal window is closed
        const recommendationsWithTimeWarning = ranked.map(rec => ({
          ...rec,
          timeWarning: urgency === 'closed' ? getMealTimeWarning(mealType as any, urgency) : undefined,
          urgency: urgency
        }));

        const duration = Date.now() - startTime;
        addBreadcrumb('recommendation_tier', 'Tier 1 SUCCESS: Using manual curation', {
          cityId,
          mealType,
          count: recommendationsWithTimeWarning.length,
          qualityAvgScore: quality.avgScore,
        });
        trackPerformance('getRestaurantRecommendations', duration, true, {
          cityId,
          mealType,
          source: 'manual',
          recommendationCount: recommendationsWithTimeWarning.length,
        });

        return {
          recommendations: recommendationsWithTimeWarning,
          source: 'manual',
          cost: 0,
          cacheHit: false
        };
      } else {
        console.log(`[HybridEngine] Manual data quality poor: ${quality.reason}, will try cache/AI`);
        addBreadcrumb('recommendation_tier', 'Tier 1 SKIP: Manual quality poor', {
          cityId,
          mealType,
          reason: quality.reason,
          avgScore: quality.avgScore,
        }, 'warning');
        // Continue to next tier
      }
    } else if (manualData && manualData.length < 10) {
      // Manual file exists but insufficient data (<10 restaurants) - use AI
      console.log(`[HybridEngine] Manual data insufficient (${manualData.length} restaurants), will check cache → AI`);
      addBreadcrumb('recommendation_tier', 'Tier 1 SKIP: Insufficient manual data', {
        cityId,
        mealType,
        count: manualData.length,
      }, 'warning');
    }

  // Tier 2: Check cache
  const routeHash = generateRouteHash(routePath);
  const cached = await getCachedRecommendations(cityId, routeHash, mealType);
  if (cached) {
    console.log(`[HybridEngine] Found cached data for ${mealType}`);

    // IMPORTANT: Evaluate cached recommendation quality
    const quality = evaluateRecommendationQuality(cached.recommendations);
    console.log(`[HybridEngine] Cache quality check:`, quality);

    if (quality.isGoodQuality) {
      console.log(`[HybridEngine] ✅ Using cached data (quality OK, saved $${cached.savedCost.toFixed(2)})`);

      // Attach time warnings if meal window is closed
      const recommendationsWithTimeWarning = cached.recommendations.map(rec => ({
        ...rec,
        timeWarning: urgency === 'closed' ? getMealTimeWarning(mealType as any, urgency) : undefined,
        urgency: urgency
      }));

      return {
        recommendations: recommendationsWithTimeWarning,
        source: 'cache',
        cost: 0,
        cacheHit: true
      };
    } else {
      console.log(`[HybridEngine] ❌ Cache quality poor: ${quality.reason}`);
      console.log(`[HybridEngine] Will regenerate with AI for better recommendations`);
      // Continue to Tier 3 (AI generation)
    }
  }

  // Tier 3: Generate with AI (with single retry on failure)
  console.log(`[HybridEngine] Generating with AI (will cost ~$0.16 per meal: $0.02 search + $0.14 API)`);
  let aiResult: { recommendations: EnhancedRestaurant[]; cost: number };
  try {
    aiResult = await generateWithAI(
      cityId,
      routePath,
      attractions,
      mealType,
      profile.corridorMeters,
      API_CONFIG.MAX_RESTAURANTS_PER_SEARCH,
      profile.cityWalkMultiplier
    );
  } catch (firstError) {
    console.warn('[HybridEngine] AI generation failed, retrying in 2s...', (firstError as Error).message);
    await new Promise(resolve => setTimeout(resolve, 2000));
    try {
      aiResult = await generateWithAI(
        cityId,
        routePath,
        attractions,
        mealType,
        profile.corridorMeters,
        API_CONFIG.MAX_RESTAURANTS_PER_SEARCH,
        profile.cityWalkMultiplier
      );
    } catch (retryError) {
      console.error('[HybridEngine] AI generation retry also failed:', (retryError as Error).message);
      await errorLogger.captureError(retryError as Error, { cityId, mealType, phase: 'tier3_retry' }, 'error');

      // Stale cache fallback: try to recover ANY cached data for this city+meal
      const staleCache = await storageService.findAnyCacheForMeal(cityId, mealType);
      if (staleCache && staleCache.recommendations.length > 0) {
        console.warn(`[HybridEngine] Recovered ${staleCache.recommendations.length} results from stale cache (${staleCache.isStale ? 'expired' : 'fresh'})`);
        const duration = Date.now() - startTime;
        trackPerformance('getRestaurantRecommendations', duration, true, {
          cityId, mealType, source: 'stale_cache',
          recommendationCount: staleCache.recommendations.length,
        });
        return {
          recommendations: staleCache.recommendations,
          source: 'stale_cache',
          cost: 0,
          cacheHit: true,
          staleCacheWarning: staleCache.staleCacheWarning,
        };
      }

      // No cache at all — return empty with offline error
      console.error('[HybridEngine] No stale cache available either — returning empty');
      aiResult = { recommendations: [], cost: 0 };
    }
  }

  // Validate AI-generated data before caching
  let validationResult;
  try {
    validationResult = validateAIGeneratedRestaurants(aiResult.recommendations, cityId);
  } catch (error) {
    console.error('[HybridEngine] Validation failed with error, treating as valid:', error);
    validationResult = {
      isValid: true,
      score: 50,
      issues: [],
      warnings: [],
      passedChecks: []
    };
  }

  // Cache for 7 days if valid, 24 hours if quality is poor
  if (aiResult.recommendations.length > 0) {
    const ttlHours = validationResult.isValid ? 168 : 24; // 7 days or 1 day
    await cacheRecommendations(cityId, routeHash, mealType, aiResult.recommendations, aiResult.cost, ttlHours);

    if (validationResult.isValid) {
      console.log(`[HybridEngine] AI results validated (score=${validationResult.score}), cached for 7 days`);
    } else {
      console.log(`[HybridEngine] AI results failed validation (score=${validationResult.score}), cached for 24h only`);
    }
  } else {
    console.warn(`[HybridEngine] NOT caching - no recommendations found (likely API error)`);
  }

    // Attach validation metadata and time warnings
    const recommendationsWithMetadata = aiResult.recommendations.map(rec => ({
      ...rec,
      timeWarning: urgency === 'closed' ? getMealTimeWarning(mealType as any, urgency) : undefined,
      urgency: urgency,
      validationWarning: validationResult.isValid
        ? undefined
        : `AI data quality: ${validationResult.score}/100`,
      validationScore: validationResult.score
    }));

    const duration = Date.now() - startTime;
    trackPerformance('getRestaurantRecommendations', duration, true, {
      cityId,
      mealType,
      source: 'ai',
      recommendationCount: recommendationsWithMetadata.length,
      cost: aiResult.cost,
    });

    return {
      recommendations: recommendationsWithMetadata,
      source: 'ai',
      cost: aiResult.cost,
      cacheHit: false
    };
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error('[HybridEngine] Failed to get recommendations:', error);

    await errorLogger.captureError(error as Error, {
      function: 'getRestaurantRecommendations',
      cityId,
      mealType,
      attractionCount: attractions.length,
      routePointCount: routePath.points.length,
      duration,
    }, 'error');

    trackPerformance('getRestaurantRecommendations', duration, false, {
      cityId,
      mealType,
      error: (error as Error).message,
    });

    // Return empty result to prevent app crash
    return {
      recommendations: [],
      source: 'ai',
      cost: 0,
      cacheHit: false
    };
  }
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
 * Cost: ~$0.16 per meal (optimized from $0.46 with bounding box search)
 * Breakdown: $0.02 (single bounding box search) + $0.14 (6-8 reviews + insights)
 *
 * @param corridorMeters - Corridor width for restaurant search (auto-detected from routing profile)
 * @param count - Number of restaurants to generate (default from API_CONFIG.MAX_RESTAURANTS_PER_SEARCH)
 * @param cityWalkMultiplier - City-specific walk time multiplier (1.0 = no adjustment, 1.5 = Venice)
 */
async function generateWithAI(
  cityId: string,
  routePath: RoutePath,
  attractions: ItineraryAttraction[],
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack',
  corridorMeters: number = 400,
  count: number = API_CONFIG.MAX_RESTAURANTS_PER_SEARCH,
  cityWalkMultiplier: number = 1.0  // IMPROVEMENT 3: City-specific walk time multiplier
): Promise<{
  recommendations: EnhancedRestaurant[];
  cost: number;
}> {

  let totalCost = 0;

  // Step 1: Discover restaurants along route (now uses bounding box + corridor filter)
  console.log(`[AI] Step 1: Discovering restaurants along route (corridor: ${corridorMeters}m)...`);
  const restaurants = await searchRestaurantsAlongRoute(routePath, cityId, corridorMeters);
  console.log(`[AI] Found ${restaurants.length} restaurants along route`);
  totalCost += 0.02; // Single bounding box search × $0.02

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
    mealType,  // Add meal type for typing consistency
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
    maxCount,
    cityWalkMultiplier  // IMPROVEMENT 3: Apply city-specific walk time multiplier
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
 * Cache recommendations with configurable TTL
 * @param ttlHours - Time to live in hours (default 168 = 7 days)
 */
async function cacheRecommendations(
  cityId: string,
  routeHash: string,
  mealType: string,
  recommendations: EnhancedRestaurant[],
  cost: number,
  ttlHours: number = 168 // Default 7 days
): Promise<void> {
  const cacheKey = `@culture_guide:ai_cache:${cityId}:${routeHash}:${mealType}:v${SCORING_VERSION}`;

  const cacheData = {
    cityId,
    routeHash,
    mealType,
    recommendations,
    generatedAt: Date.now(),
    expiresAt: Date.now() + (ttlHours * 60 * 60 * 1000), // ttlHours in milliseconds
    cost
  };

  await storageService.setItem(cacheKey, JSON.stringify(cacheData));
  const ttlDays = ttlHours / 24;
  console.log(`[Cache] Stored recommendations for ${cityId}:${mealType} (expires in ${ttlDays} days)`);
}

/**
 * Get cached recommendations if not expired
 */
async function getCachedRecommendations(
  cityId: string,
  routeHash: string,
  mealType: string
): Promise<{ recommendations: EnhancedRestaurant[]; savedCost: number } | null> {
  const cacheKey = `@culture_guide:ai_cache:${cityId}:${routeHash}:${mealType}:v${SCORING_VERSION}`;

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
  source: 'manual' | 'cache' | 'ai' | 'stale_cache';
  cost: number;
}> {
  console.log('[HybridEngine] Getting all meals with cross-meal deduplication');

  let totalCost = 0;
  let overallSource: 'manual' | 'cache' | 'ai' | 'stale_cache' = 'manual';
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
    console.warn(`[HybridEngine] Empty meals detected: ${emptyMeals.join(', ')} - generating AI separately for each`);

    // Clear cache for all empty meals
    for (const meal of emptyMeals) {
      const cacheKey = `@culture_guide:ai_cache:${cityId}:${routeHash}:${meal}:v${SCORING_VERSION}`;
      await AsyncStorage.removeItem(cacheKey);
    }

    // Track validation results for summary logging
    const mealValidations: Record<string, { score: number; issues: number }> = {};

    // Generate AI separately for each empty meal
    // This ensures each meal gets properly ranked restaurants for its route zone
    for (const meal of emptyMeals) {
      console.log(`[HybridEngine] Generating AI for ${meal}`);

      const profile = await detectRoutingProfile(cityId, attractions);
      const aiResult = await generateWithAI(
        cityId,
        routePath,
        attractions,
        meal,  // Each meal gets its own generation with proper ranking
        profile.corridorMeters,
        API_CONFIG.MAX_RESTAURANTS_PER_SEARCH,
        profile.cityWalkMultiplier  // IMPROVEMENT 3: Apply city-specific walk time multiplier
      );

      totalCost += aiResult.cost;
      overallSource = 'ai';

      // Validate AI-generated data
      let validationResult;
      try {
        validationResult = validateAIGeneratedRestaurants(aiResult.recommendations, cityId);
        // Store for summary logging
        mealValidations[meal] = {
          score: validationResult.score,
          issues: validationResult.issues.length
        };
      } catch (error) {
        console.error(`[HybridEngine] Validation failed for ${meal}, treating as valid:`, error);
        validationResult = {
          isValid: true,
          score: 50,
          issues: [],
          warnings: [],
          passedChecks: []
        };
        mealValidations[meal] = { score: 50, issues: 0 };
      }

      // Filter out already-used restaurants (cross-meal deduplication)
      const uniqueRestaurants = aiResult.recommendations.filter(r => !usedRestaurantIds.has(r.id));

      // Attach validation metadata
      const uniqueWithMetadata = uniqueRestaurants.map(r => ({
        ...r,
        validationWarning: validationResult.isValid
          ? undefined
          : `AI data quality: ${validationResult.score}/100`,
        validationScore: validationResult.score
      }));

      // Assign to the appropriate meal
      if (meal === 'breakfast') {
        breakfast = uniqueWithMetadata;
        breakfast.forEach(r => usedRestaurantIds.add(r.id));
      } else if (meal === 'lunch') {
        lunch = uniqueWithMetadata;
        lunch.forEach(r => usedRestaurantIds.add(r.id));
      } else if (meal === 'dinner') {
        dinner = uniqueWithMetadata;
      }

      // Cache the results with variable TTL based on validation
      if (uniqueWithMetadata.length > 0) {
        const ttlHours = validationResult.isValid ? 168 : 24;
        await cacheRecommendations(cityId, routeHash, meal, uniqueWithMetadata, aiResult.cost, ttlHours);

        if (validationResult.isValid) {
          console.log(`[HybridEngine] ${meal} validated (score=${validationResult.score}), cached for 7 days`);
        } else {
          console.log(`[HybridEngine] ${meal} failed validation (score=${validationResult.score}), cached for 24h`);
        }
      }

      console.log(`[HybridEngine] Assigned ${uniqueWithMetadata.length} restaurants to ${meal}`);
    }

    // Log validation summary for Venice or other cities with AI generation
    if (cityId.toLowerCase().includes('venice') || Object.keys(mealValidations).length > 0) {
      console.log(`[HybridEngine] ${cityId} generation complete:`);
      for (const [meal, validation] of Object.entries(mealValidations)) {
        console.log(`[HybridEngine]   ${meal}: ${validation.score}/100 (${validation.issues} issues)`);
      }
    }
  } else {
    // Update source priority from first pass
    if (breakfastResult.source === 'ai' || lunchResult.source === 'ai' || dinnerResult.source === 'ai') {
      overallSource = 'ai';
    } else if (breakfastResult.source === 'stale_cache' || lunchResult.source === 'stale_cache' || dinnerResult.source === 'stale_cache') {
      overallSource = 'stale_cache';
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
