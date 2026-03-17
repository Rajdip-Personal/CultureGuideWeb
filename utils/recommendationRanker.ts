import { Restaurant, RestaurantRecommendation, RoutePath, ItineraryAttraction, ScoreBreakdown } from '../types';
import { analyzeRestaurants, filterTouristTraps } from './touristTrapDetector';
import {
  calculateDistance,
  findNearestRoutePoint,
  getRouteContextDescription,
  getMealTypeForTime
} from './routePathGenerator';

/**
 * Scoring algorithm version
 * Increment when scoring logic changes to invalidate old cached scores
 *
 * VERSION HISTORY:
 * - v1: Initial scoring
 * - v2: Hotel proximity bonuses, route progression penalties
 * - v3: Meal time awareness, reservation accessibility bonus, Venice walk multiplier
 * - v4: Rebalanced weights (convenience 39% of total), hard exclusion for 0 convenience,
 *       distance check on hotel bonus
 * - v5: Dinner hotel-return bonus (near-hotel restaurants get +5 instead of -15),
 *       meal service filtering (bakeries only for breakfast, restaurants only for lunch/dinner)
 * - v6: Breakfast directional zone — uses hotel distance + direction toward first attraction
 *       instead of route point index. scoreBreakdown now includes distanceScore,
 *       progressionScore, hotelBonus sub-components.
 */
export const SCORING_VERSION = 6;

// Breakfast zone constants
const BREAKFAST_CLOSE_METERS = 600;        // +5 zone
const BREAKFAST_MEDIUM_METERS = 1000;      // +3 zone
const BREAKFAST_DIRECTION_TOLERANCE = 200; // Allow this much backtrack (meters)

/**
 * v5: Determine which meals a restaurant can serve based on type/cuisine.
 * Used to filter out inappropriate meal matches (e.g., bakery for dinner).
 */
export function getServableMeals(restaurant: Restaurant): Set<string> {
  try {
    const type = restaurant?.type;
    const cuisines = (restaurant?.cuisineTypes || []).map(c => c.toLowerCase());
    const nameLower = (restaurant?.name || '').toLowerCase();

    if (type === 'bakery' || type === 'patisserie') {
      return new Set(['breakfast', 'lunch']);
    }
    if (type === 'gelateria') {
      return new Set(['snack']);
    }
    if (cuisines.some(c => c.includes('cafe') || c.includes('café') || c.includes('coffee'))) {
      return new Set(['breakfast', 'lunch', 'snack']);
    }
    // Check name/cuisine for breakfast indicators (brasseries, brunch spots, hotels, etc.)
    const breakfastIndicators = ['breakfast', 'brunch', 'brasserie', 'morning', 'croissant', 'petit déjeuner', 'hotel', 'hôtel'];
    if (breakfastIndicators.some(kw => nameLower.includes(kw) || cuisines.some(c => c.includes(kw)))) {
      return new Set(['breakfast', 'lunch', 'dinner']);
    }

    if (type === 'restaurant') {
      // Check weeklyHours for early opening (before 10:00) — indicates breakfast service
      const weeklyHours = restaurant.weeklyHours;
      if (weeklyHours) {
        const opensEarly = Object.values(weeklyHours).some(periods => {
          if (periods === 'closed' || !Array.isArray(periods)) return false;
          return periods.some(p => {
            const hour = parseInt(p.open.split(':')[0], 10);
            return hour < 10;
          });
        });
        if (opensEarly) {
          return new Set(['breakfast', 'lunch', 'dinner']);
        }
      }
      return new Set(['lunch', 'dinner']);
    }

    // AI-generated restaurants or unknown types — default to lunch and dinner
    return new Set(['lunch', 'dinner']);
  } catch {
    // Never crash — return safe default
    return new Set(['lunch', 'dinner']);
  }
}

/**
 * Recommendation Ranker
 *
 * Ranks restaurants based on context-aware composite scoring (v4):
 * - Quality (0-25 pts): Rating × review count weight
 * - Authenticity (0-20 pts): (100 - touristTrapScore) / 5
 * - Convenience (0-43 pts): Distance from route + route progression (breakfast=start, lunch=middle, dinner=end)
 * - Timing (0-15 pts): Open at meal time + matches meal type
 * - Curation (0-5 pts bonus): Manually curated restaurant
 * - Accessibility (0-2 pts bonus): No reservation required
 *
 * Total: 0-110 composite score (convenience is now 39% of total to emphasize walkability)
 */

/**
 * Rank restaurants for a specific meal type
 * Returns top N recommendations sorted by context score
 *
 * @param cityWalkMultiplier - IMPROVEMENT 3: Multiply walk times by this factor (1.5 for Venice, 1.2 for Rome, 1.0 for Paris)
 */
export function rankRestaurantsForMeal(
  restaurants: Restaurant[],
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack',
  routePath: RoutePath,
  attractions: ItineraryAttraction[],
  currentTime: Date = new Date(),
  cityId: string = 'paris',
  topN: number = 5,
  cityWalkMultiplier: number = 1.0
): RestaurantRecommendation[] {
  console.log('[recommendationRanker] Ranking restaurants for', mealType);
  console.log('[recommendationRanker] Input restaurants:', restaurants.length);

  // 1. Analyze tourist trap scores
  const analyzed = analyzeRestaurants(restaurants, cityId);

  // 2. Filter out tourist traps (score > 70)
  const authentic = filterTouristTraps(analyzed);
  console.log('[recommendationRanker] After tourist trap filter:', authentic.length, 'restaurants');

  if (authentic.length === 0) {
    console.warn('[recommendationRanker] No authentic restaurants found');
    return [];
  }

  // v5: Filter restaurants that don't serve this meal type
  let mealFiltered = authentic.filter(r => getServableMeals(r).has(mealType));
  console.log('[recommendationRanker] After meal service filter:', mealFiltered.length, 'restaurants');

  // v5: Fallback when too few meal-appropriate places found (< 3)
  // Include other open restaurants but they won't get timing bonus
  if (mealFiltered.length < 3 && mealType === 'breakfast') {
    const extraRestaurants = authentic.filter(r => !getServableMeals(r).has(mealType));
    if (extraRestaurants.length > 0) {
      console.log(`[MealFilter] Only ${mealFiltered.length} results for ${mealType} after filter, relaxing type restriction (+${extraRestaurants.length} restaurants)`);
      mealFiltered = [...mealFiltered, ...extraRestaurants];
    }
  }

  if (mealFiltered.length === 0) {
    console.warn(`[recommendationRanker] No restaurants serve ${mealType}`);
    return [];
  }

  // 3. Calculate context scores for each restaurant
  const scoredWithNulls = mealFiltered.map(restaurant => {
    const scores = calculateContextScore(
      restaurant as Restaurant & { touristTrapScore: number },
      mealType,
      routePath,
      attractions,
      currentTime,
      cityWalkMultiplier
    );

    // v4 FIX #1: Filter out restaurants with null scores (0 convenience)
    if (scores === null) {
      return null;
    }

    const routeContext = getRouteContextDescription(
      restaurant.coordinates,
      routePath,
      attractions
    );

    // v4 FIX #4: Enhanced logging for debugging rankings
    const nearest = findNearestRoutePoint(restaurant.coordinates, routePath);
    const distance = nearest ? Math.round(nearest.distance * cityWalkMultiplier) : 0;
    const walkTime = nearest ? Math.round((nearest.distance * cityWalkMultiplier) / 83) : 0;

    console.log(
      `[Ranker] ${restaurant.name} | ` +
      `total=${scores.total} | ` +
      `quality=${scores.quality.toFixed(1)}/25 | ` +
      `auth=${scores.authenticity.toFixed(1)}/20 | ` +
      `conv=${scores.convenience.toFixed(1)}/43 (dist=${scores.distanceScore} prog=${scores.progressionScore} hotel=${scores.hotelBonus}) | ` +
      `timing=${scores.timing.toFixed(1)}/15 | ` +
      `cur=${scores.curation}/5 | ` +
      `dist=${distance}m | ` +
      `walkTime=${walkTime}min`
    );

    // Ensure routeContext has required fields
    const finalRouteContext = routeContext ? {
      ...routeContext,
      estimatedTime: routeContext.estimatedTime || '12:00 PM'
    } : {
      position: 'after' as const,
      nearbyAttraction: attractions[0]?.name || 'Start',
      estimatedTime: '12:00 PM',
      walkTime: 0,
      routeFit: 'Along your route'
    };

    const recommendation: RestaurantRecommendation = {
      ...restaurant,
      contextScore: scores.total,
      scoreBreakdown: scores, // CACHE: Store breakdown for modal (performance optimization)
      touristTrapScore: (restaurant as Restaurant & { touristTrapScore: number }).touristTrapScore,
      mealType,
      routeContext: finalRouteContext,
      signatureDish: undefined, // To be filled from curation data
      localTip: undefined // To be filled from curation data
    };

    return recommendation;
  });

  // v4 FIX #1: Filter out null entries (restaurants with 0 convenience)
  const scored = scoredWithNulls.filter((r): r is RestaurantRecommendation => r !== null);

  console.log(`[Ranker] After filtering: ${scored.length} restaurants (excluded ${scoredWithNulls.length - scored.length} with 0 convenience)`);

  // 4. Sort by context score (descending)
  const sorted = scored.sort((a, b) => b.contextScore - a.contextScore);

  // 5. Apply diversity filter (max 2 of same cuisine type)
  const diverse = applyDiversityFilter(sorted, topN * 2); // Get 2x for filtering

  // 6. Return top N
  const topRecommendations = diverse.slice(0, topN);

  // v4 FIX #4: Enhanced final ranking logs
  console.log(`[Ranker] ${mealType.toUpperCase()} ranking for ${cityId}:`);
  topRecommendations.forEach((rec, idx) => {
    console.log(
      `[Ranker]   ${idx + 1}. ${rec.name} (${rec.contextScore}pts) - ${rec.routeContext.routeFit}`
    );
  });

  return topRecommendations;
}

/**
 * Calculate composite context score for a restaurant
 * Returns breakdown of scores and total (0-110) or null if restaurant should be excluded
 * v4: Returns null if convenience score is 0 (hard exclusion for restaurants >800m from route)
 * EXPORTED for use in ScoreBreakdownModal
 *
 * @param cityWalkMultiplier - IMPROVEMENT 3: Multiply walk times by this factor (1.5 for Venice)
 */
export function calculateContextScore(
  restaurant: Restaurant & { touristTrapScore: number },
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack',
  routePath: RoutePath,
  attractions: ItineraryAttraction[],
  currentTime: Date,
  cityWalkMultiplier: number = 1.0
): ScoreBreakdown | null {
  // 1. Quality Score (0-25 pts) - v4: Rebalanced from 30
  const quality = calculateQualityScore(restaurant.rating, restaurant.reviewCount);

  // 2. Authenticity Score (0-20 pts) - v4: Rebalanced from 25
  const authenticity = calculateAuthenticityScore(restaurant.touristTrapScore);

  // 3. Convenience Score (0-43 pts) - v4: Rebalanced from 33, now 39% of total
  const convenienceResult = calculateConvenienceScore(restaurant.coordinates, routePath, mealType, cityWalkMultiplier);

  // v4 FIX #1: Hard exclusion — null means >800m from route
  if (convenienceResult === null) {
    const nearest = findNearestRoutePoint(restaurant.coordinates, routePath);
    const distance = nearest ? Math.round(nearest.distance * cityWalkMultiplier) : 'unknown';
    const walkTime = nearest ? Math.round((nearest.distance * cityWalkMultiplier) / 83) : 'unknown';

    console.log(
      `[Ranker] EXCLUDED ${restaurant.name}: too far from route ` +
      `(distance=${distance}m, walkTime=${walkTime}min)`
    );
    return null;
  }

  const convenience = convenienceResult.total;

  // Hard exclusion for zero convenience score
  if (convenience <= 0) {
    const nearest = findNearestRoutePoint(restaurant.coordinates, routePath);
    const distance = nearest ? Math.round(nearest.distance * cityWalkMultiplier) : 'unknown';
    const walkTime = nearest ? Math.round((nearest.distance * cityWalkMultiplier) / 83) : 'unknown';

    console.log(
      `[Ranker] EXCLUDED ${restaurant.name}: zero convenience score ` +
      `(distance=${distance}m, walkTime=${walkTime}min)`
    );
    return null;
  }

  // 4. Timing Score (0-15 pts)
  const timing = calculateTimingScore(restaurant, mealType, currentTime);

  // 5. Curation Bonus (0-5 pts)
  const curation = isCuratedRestaurant(restaurant.id) ? 5 : 0;

  // IMPROVEMENT 2: Accessibility bonus for restaurants with no reservation requirement (+2 pts)
  const accessibilityBonus = (restaurant.reservationRequired === 'none') ? 2 : 0;

  const total = quality + authenticity + convenience + timing + curation + accessibilityBonus;

  return {
    quality,
    authenticity,
    convenience,
    timing,
    curation,
    total: Math.round(total),
    distanceScore: convenienceResult.distanceScore,
    progressionScore: convenienceResult.progressionScore,
    hotelBonus: convenienceResult.hotelBonus,
  };
}

/**
 * Quality Score: Rating × review count weight
 * v4: Rebalanced to max 25 pts (was 30 pts)
 * 4.5★ + 1000+ reviews = 25 pts (maximum)
 * 4.0★ + 100+ reviews = ~17 pts
 * 3.5★ + 50+ reviews = ~8 pts
 */
function calculateQualityScore(rating: number, reviewCount: number): number {
  // Rating component (0-12.5 pts): (rating / 5) × 12.5
  const ratingScore = (rating / 5) * 12.5;

  // Review count component (0-12.5 pts): logarithmic scale
  // 1000+ reviews = 12.5 pts, 100 reviews = 10 pts, 10 reviews = 5 pts
  const reviewScore = Math.min(12.5, Math.log10(reviewCount + 1) * 4.166);

  return ratingScore + reviewScore;
}

/**
 * Authenticity Score: Based on tourist trap score
 * v4: Rebalanced to max 20 pts (was 25 pts)
 * Lower tourist trap score = higher authenticity
 * Score 0 (most authentic) = 20 pts
 * Score 70 (threshold) = 6 pts
 * Score 100 (tourist trap) = 0 pts
 */
function calculateAuthenticityScore(touristTrapScore: number): number {
  return (100 - touristTrapScore) / 5;
}

/**
 * Convenience Score: Distance from route + route progression matching meal type
 * v4: Rebalanced to max 43 pts (was 33 pts) - 39% of total score
 * v6: Breakfast uses hotel distance + direction check instead of route progression
 *
 * Distance component (0-43 pts):
 *   <100m = 43 pts, 100-200m = 38 pts, 200-400m = 32 pts, 400-600m = 21 pts, 600-800m = 10 pts, >800m = 0 pts (EXCLUDED)
 *
 * Route Progression component (-15 to +5 pts):
 *   Breakfast (v6): hotel distance + direction toward first attraction
 *     ≤600m AND on-the-way → +5
 *     ≤1000m AND on-the-way → +3
 *     too far OR wrong direction → -15
 *     fallback (no hotel): 0-33% route progression
 *   Lunch: bonus for restaurants in MIDDLE of route (33-66% progression)
 *   Dinner: bonus for restaurants near END of route (66-100% progression)
 *   Wrong zone penalty: -15 pts
 *
 * Hotel Proximity Bonuses (v4: now requires distance check):
 *   Breakfast/dinner near hotel (<500m from hotel): +5 pts
 *
 * @param cityWalkMultiplier - IMPROVEMENT 3: Multiply walk times by this factor (1.5 for Venice, 1.2 for Rome)
 */
function calculateConvenienceScore(
  coordinates: { latitude: number; longitude: number },
  routePath: RoutePath,
  mealType?: 'breakfast' | 'lunch' | 'dinner' | 'snack',
  cityWalkMultiplier: number = 1.0
): { distanceScore: number; progressionScore: number; hotelBonus: number; total: number } | null {
  const nearest = findNearestRoutePoint(coordinates, routePath);

  if (!nearest) return { distanceScore: 0, progressionScore: 0, hotelBonus: 0, total: 0 };

  // IMPROVEMENT 3: Apply city-specific walk multiplier to distance
  const rawDistance = nearest.distance;
  const distance = rawDistance * cityWalkMultiplier;
  const walkTime = Math.round(distance / 83); // 83m/min = 5km/h walk speed

  if (cityWalkMultiplier > 1.0) {
    console.log(`[ConvenienceScore] Applied ${cityWalkMultiplier}x multiplier: ${rawDistance}m → ${Math.round(distance)}m effective walk`);
  }

  // Hotel proximity escape hatch for breakfast/dinner
  // Restaurants near the hotel should not be excluded even if far from route points
  let hotelDist: number | null = null;
  if (mealType === 'breakfast' || mealType === 'dinner') {
    const hotelPoint = routePath.points.find(p => p.attractionId === 'hotel-start');
    if (hotelPoint) {
      hotelDist = calculateDistance(coordinates, hotelPoint.coordinates) * cityWalkMultiplier;
    }
  }

  // Use whichever is closer (route or hotel) for exclusion and scoring
  const effectiveDistance = (hotelDist !== null && hotelDist < distance) ? hotelDist : distance;
  const effectiveWalkTime = Math.round(effectiveDistance / 83);

  // CRITICAL v4: Hard exclusion for restaurants >800m (~10min walk)
  if (effectiveDistance > 800) {
    console.log(
      `[ConvenienceScore] Restaurant too far (route=${Math.round(distance)}m, hotel=${hotelDist !== null ? Math.round(hotelDist) + 'm' : 'n/a'}, effective=${Math.round(effectiveDistance)}m, ${effectiveWalkTime}min walk), returning null for exclusion`
    );
    return null; // Signal exclusion
  }

  // Distance component (0-43 pts) — use effective distance (min of route, hotel)
  let distanceScore = 0;
  if (effectiveDistance < 100) distanceScore = 43;
  else if (effectiveDistance < 200) distanceScore = 38;
  else if (effectiveDistance < 400) distanceScore = 32;
  else if (effectiveDistance < 600) distanceScore = 21;
  else if (effectiveDistance < 800) distanceScore = 10;

  // Route progression component (-15 to +5 pts)
  let progressionScore = 0;
  let hotelBonus = 0;

  if (mealType && routePath.points.length > 0) {
    const nearestIndex = routePath.points.findIndex(
      p => p.coordinates.latitude === nearest.point.coordinates.latitude &&
           p.coordinates.longitude === nearest.point.coordinates.longitude
    );

    if (nearestIndex !== -1) {
      const progression = nearestIndex / (routePath.points.length - 1);
      const WRONG_ZONE_PENALTY = -15;

      if (mealType === 'breakfast') {
        // v6: Direction-aware breakfast zone
        const hotelPoint = routePath.points.find(p => p.attractionId === 'hotel-start');

        if (hotelPoint) {
          // Find first real attraction (not hotel-start)
          const firstAttractionPoint = routePath.points.find(
            p => p.attractionId && p.attractionId !== 'hotel-start'
          );

          const distanceFromHotel = calculateDistance(coordinates, hotelPoint.coordinates);

          // Directional check: is restaurant on the way to first attraction?
          let isOnTheWay = true; // Default true if no first attraction found
          if (firstAttractionPoint) {
            const hotelToFirst = calculateDistance(
              hotelPoint.coordinates,
              firstAttractionPoint.coordinates
            );
            const restaurantToFirst = calculateDistance(
              coordinates,
              firstAttractionPoint.coordinates
            );
            isOnTheWay = restaurantToFirst <= hotelToFirst + BREAKFAST_DIRECTION_TOLERANCE;
          }

          if (distanceFromHotel <= BREAKFAST_CLOSE_METERS && isOnTheWay) {
            progressionScore = 5;
          } else if (distanceFromHotel <= BREAKFAST_MEDIUM_METERS && isOnTheWay) {
            progressionScore = 3;
          } else {
            progressionScore = WRONG_ZONE_PENALTY;
          }

          console.log(
            `[Ranker] Breakfast zone: ${JSON.stringify({ lat: coordinates.latitude.toFixed(4), lon: coordinates.longitude.toFixed(4) })} | ` +
            `hotelDist=${Math.round(distanceFromHotel)}m | ` +
            `isOnTheWay=${isOnTheWay} | ` +
            `progressionScore=${progressionScore}`
          );

          // Hotel proximity bonus for breakfast (<500m)
          if (distanceFromHotel <= 500) {
            hotelBonus = 5;
            console.log(
              `[ConvenienceScore] Hotel proximity bonus applied for breakfast: ` +
              `${Math.round(distanceFromHotel)}m from hotel`
            );
          }
        } else {
          // No hotel in route — fall back to progression %
          if (progression <= 0.33) progressionScore = 5;
          else if (progression <= 0.50) progressionScore = 3;
          else progressionScore = WRONG_ZONE_PENALTY;

          console.log(
            `[Ranker] Breakfast zone (no hotel fallback): ` +
            `progression=${progression.toFixed(2)} | ` +
            `progressionScore=${progressionScore}`
          );
        }
      } else if (mealType === 'lunch') {
        // Lunch — unchanged from v5
        if (progression >= 0.33 && progression <= 0.66) progressionScore = 5;
        else if (progression >= 0.20 && progression <= 0.80) progressionScore = 3;
        else progressionScore = WRONG_ZONE_PENALTY;
      } else if (mealType === 'dinner') {
        // v7: Dinner — 360° hotel proximity + end-of-route bonus
        let nearHotel = false;
        const hotelPoint = routePath.points.find(p => p.attractionId === 'hotel-start');
        if (hotelPoint) {
          const distanceToHotel = calculateDistance(coordinates, hotelPoint.coordinates);
          // 360° hotel proximity check — no progression gate
          if (distanceToHotel <= 500) {
            nearHotel = true;
            progressionScore = 5;
            console.log(
              `[ConvenienceScore] v7 dinner hotel-return bonus: ` +
              `${Math.round(distanceToHotel)}m from hotel (progression=${progression.toFixed(2)})`
            );
          }
        }
        if (!nearHotel) {
          if (progression >= 0.66) progressionScore = 5;
          else if (progression >= 0.50) progressionScore = 3;
          else progressionScore = WRONG_ZONE_PENALTY;
        }

        // Hotel proximity bonus for dinner (<500m) — 360° around hotel
        if (hotelPoint) {
          const distanceToHotel = calculateDistance(coordinates, hotelPoint.coordinates);
          if (distanceToHotel <= 500) {
            hotelBonus = 5;
            console.log(
              `[ConvenienceScore] Hotel proximity bonus applied for dinner: ` +
              `${Math.round(distanceToHotel)}m from hotel`
            );
          }
        }
      }
    }
  }

  const total = distanceScore + progressionScore + hotelBonus;
  return { distanceScore, progressionScore, hotelBonus, total };
}

/**
 * Timing Score: Matches meal time + is open
 * Open at meal time = 10 pts
 * Meal type matches (breakfast spot for breakfast) = 5 pts
 */
function calculateTimingScore(
  restaurant: Restaurant,
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack',
  currentTime: Date
): number {
  let score = 0;

  // Open now = 10 pts
  if (restaurant.isOpenNow) {
    score += 10;
  }

  // Meal type match = 5 pts
  // Check cuisine types and restaurant type for breakfast indicators
  if (mealType === 'breakfast') {
    const breakfastTypes = ['cafe', 'bakery', 'breakfast'];
    const hasCuisineMatch = restaurant.cuisineTypes.some(ct =>
      breakfastTypes.some(bt => ct.toLowerCase().includes(bt))
    );
    const hasTypeMatch = restaurant.type === 'bakery' || restaurant.type === 'patisserie';
    if (hasCuisineMatch || hasTypeMatch) {
      score += 5;
      if (hasTypeMatch) {
        console.log(
          `[Ranker] Breakfast establishment bonus: +5 for ${restaurant.name} ` +
          `(type=${restaurant.type})`
        );
      }
    }
  } else if (mealType === 'lunch' || mealType === 'dinner') {
    // Most restaurants work for lunch/dinner
    score += 3;
  }

  return score;
}

/**
 * Check if restaurant is manually curated
 * (Will be filled from signature dishes database later)
 */
function isCuratedRestaurant(restaurantId: string): boolean {
  // Placeholder: Check against curated restaurant IDs
  // In Phase 5, this will check signatureDishes.ts
  const curatedIds = [
    'paris-1', 'paris-2', 'paris-3', 'paris-4', 'paris-5',
    'paris-6', 'paris-7', 'paris-8', 'paris-9', 'paris-10'
    // ... more from plan document
  ];

  return curatedIds.includes(restaurantId);
}

/**
 * Apply diversity filter to avoid too many of same cuisine
 * Max 2 restaurants per cuisine type
 */
function applyDiversityFilter(
  recommendations: RestaurantRecommendation[],
  maxResults: number
): RestaurantRecommendation[] {
  const diverse: RestaurantRecommendation[] = [];
  const cuisineCounts: Record<string, number> = {};

  for (const rec of recommendations) {
    if (diverse.length >= maxResults) break;

    // Get primary cuisine (first in list)
    const primaryCuisine = rec.cuisineTypes[0] || 'Restaurant';

    // Check count for this cuisine
    const count = cuisineCounts[primaryCuisine] || 0;

    // Allow max 2 of same cuisine
    if (count < 2) {
      diverse.push(rec);
      cuisineCounts[primaryCuisine] = count + 1;
    }
  }

  // If we don't have enough diverse options, fill with remaining
  if (diverse.length < maxResults) {
    for (const rec of recommendations) {
      if (diverse.length >= maxResults) break;
      if (!diverse.includes(rec)) {
        diverse.push(rec);
      }
    }
  }

  console.log('[recommendationRanker] Diversity filter:', recommendations.length, '→', diverse.length);

  return diverse;
}

/**
 * Evaluate quality of recommendations
 * Returns true if recommendations meet quality standards
 * Quality criteria:
 * - At least 2 recommendations
 * - Average context score >= 50
 * - All recommendations have convenience score > 0 (within 800m)
 * - At least 60% have score >= 60
 */
export function evaluateRecommendationQuality(
  recommendations: RestaurantRecommendation[]
): {
  isGoodQuality: boolean;
  reason: string;
  avgScore: number;
  avgDistance: number;
} {
  if (recommendations.length < 2) {
    return {
      isGoodQuality: false,
      reason: 'Too few recommendations',
      avgScore: 0,
      avgDistance: 0
    };
  }

  const avgScore = recommendations.reduce((sum, rec) => sum + rec.contextScore, 0) / recommendations.length;

  // Calculate average distance from route
  const avgDistance = recommendations.reduce((sum, rec) => {
    const walkTime = rec.routeContext.walkTime || 0;
    return sum + walkTime;
  }, 0) / recommendations.length;

  // Check if all have convenience > 0 (within 800m)
  const allWithinDistance = recommendations.every(rec =>
    rec.scoreBreakdown && rec.scoreBreakdown.convenience > 0
  );

  if (!allWithinDistance) {
    return {
      isGoodQuality: false,
      reason: 'Some restaurants too far from route',
      avgScore,
      avgDistance
    };
  }

  // Check if 60% have good scores
  const goodScoreCount = recommendations.filter(rec => rec.contextScore >= 60).length;
  const goodScorePercentage = goodScoreCount / recommendations.length;

  if (goodScorePercentage < 0.6) {
    return {
      isGoodQuality: false,
      reason: `Only ${Math.round(goodScorePercentage * 100)}% have good scores (need 60%)`,
      avgScore,
      avgDistance
    };
  }

  if (avgScore < 50) {
    return {
      isGoodQuality: false,
      reason: `Average score too low (${Math.round(avgScore)})`,
      avgScore,
      avgDistance
    };
  }

  return {
    isGoodQuality: true,
    reason: 'Quality recommendations',
    avgScore,
    avgDistance
  };
}

/**
 * Get recommendations for all meals in a day
 * Returns separate arrays for breakfast, lunch, dinner
 */
export function rankRestaurantsForDay(
  restaurants: Restaurant[],
  routePath: RoutePath,
  attractions: ItineraryAttraction[],
  cityId: string = 'paris'
): {
  breakfast: RestaurantRecommendation[];
  lunch: RestaurantRecommendation[];
  dinner: RestaurantRecommendation[];
  snacks: RestaurantRecommendation[];
} {
  console.log('[recommendationRanker] Ranking restaurants for full day');

  const currentTime = new Date();

  return {
    breakfast: rankRestaurantsForMeal(restaurants, 'breakfast', routePath, attractions, currentTime, cityId, 3),
    lunch: rankRestaurantsForMeal(restaurants, 'lunch', routePath, attractions, currentTime, cityId, 5),
    dinner: rankRestaurantsForMeal(restaurants, 'dinner', routePath, attractions, currentTime, cityId, 5),
    snacks: rankRestaurantsForMeal(restaurants, 'snack', routePath, attractions, currentTime, cityId, 3)
  };
}

/**
 * Get explanation for why a restaurant was recommended
 */
export function getRecommendationReasoning(
  recommendation: RestaurantRecommendation
): string {
  const reasons: string[] = [];

  // High quality
  if (recommendation.rating >= 4.5 && recommendation.reviewCount >= 500) {
    reasons.push(`Highly rated (${recommendation.rating}★ from ${recommendation.reviewCount.toLocaleString()} reviews)`);
  }

  // Authentic
  if (recommendation.touristTrapScore < 30) {
    reasons.push(`Authentic local spot`);
  }

  // Convenient
  if (recommendation.routeContext.walkTime <= 5) {
    reasons.push(`Only ${recommendation.routeContext.walkTime} min from your route`);
  }

  // Curated
  if (recommendation.signatureDish) {
    reasons.push(`Famous for ${recommendation.signatureDish.name}`);
  }

  return reasons.join(' • ');
}
