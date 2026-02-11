import { Restaurant, RestaurantRecommendation, RoutePath, ItineraryAttraction, ScoreBreakdown } from '../types';
import { analyzeRestaurants, filterTouristTraps } from './touristTrapDetector';
import {
  calculateDistance,
  findNearestRoutePoint,
  getRouteContextDescription,
  getMealTypeForTime
} from './routePathGenerator';

/**
 * Recommendation Ranker
 *
 * Ranks restaurants based on context-aware composite scoring:
 * - Quality (0-30 pts): Rating × review count weight
 * - Authenticity (0-25 pts): (100 - touristTrapScore) / 4
 * - Convenience (0-25 pts): Distance from route + route progression (breakfast=start, lunch=middle, dinner=end)
 * - Timing (0-15 pts): Open at meal time + matches meal type
 * - Curation (0-5 pts bonus): Manually curated restaurant
 *
 * Total: 0-100 composite score
 */

/**
 * Rank restaurants for a specific meal type
 * Returns top N recommendations sorted by context score
 */
export function rankRestaurantsForMeal(
  restaurants: Restaurant[],
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack',
  routePath: RoutePath,
  attractions: ItineraryAttraction[],
  currentTime: Date = new Date(),
  cityId: string = 'paris',
  topN: number = 5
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

  // 3. Calculate context scores for each restaurant
  const scored = authentic.map(restaurant => {
    const scores = calculateContextScore(
      restaurant,
      mealType,
      routePath,
      attractions,
      currentTime
    );

    const routeContext = getRouteContextDescription(
      restaurant.coordinates,
      routePath,
      attractions
    );

    const recommendation: RestaurantRecommendation = {
      ...restaurant,
      contextScore: scores.total,
      scoreBreakdown: scores, // CACHE: Store breakdown for modal (performance optimization)
      touristTrapScore: restaurant.touristTrapScore,
      mealType,
      routeContext: routeContext || {
        position: 'after',
        nearbyAttraction: attractions[0]?.name || 'Start',
        estimatedTime: attractions[0]?.estimatedTime,
        walkTime: 0,
        routeFit: 'Along your route'
      },
      signatureDish: undefined, // To be filled from curation data
      localTip: undefined // To be filled from curation data
    };

    return recommendation;
  });

  // 4. Sort by context score (descending)
  const sorted = scored.sort((a, b) => b.contextScore - a.contextScore);

  // 5. Apply diversity filter (max 2 of same cuisine type)
  const diverse = applyDiversityFilter(sorted, topN * 2); // Get 2x for filtering

  // 6. Return top N
  const topRecommendations = diverse.slice(0, topN);

  console.log('[recommendationRanker] Top recommendations:', topRecommendations.length);
  topRecommendations.forEach((rec, idx) => {
    console.log(
      `  ${idx + 1}. ${rec.name} - Score: ${rec.contextScore}, ${rec.routeContext.routeFit}`
    );
  });

  return topRecommendations;
}

/**
 * Calculate composite context score for a restaurant
 * Returns breakdown of scores and total (0-100)
 * EXPORTED for use in ScoreBreakdownModal
 */
export function calculateContextScore(
  restaurant: Restaurant & { touristTrapScore: number },
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack',
  routePath: RoutePath,
  attractions: ItineraryAttraction[],
  currentTime: Date
): ScoreBreakdown {
  // 1. Quality Score (0-30 pts)
  const quality = calculateQualityScore(restaurant.rating, restaurant.reviewCount);

  // 2. Authenticity Score (0-25 pts)
  const authenticity = calculateAuthenticityScore(restaurant.touristTrapScore);

  // 3. Convenience Score (0-25 pts) - includes route progression bonus
  const convenience = calculateConvenienceScore(restaurant.coordinates, routePath, mealType);

  // 4. Timing Score (0-15 pts)
  const timing = calculateTimingScore(restaurant, mealType, currentTime);

  // 5. Curation Bonus (0-5 pts)
  const curation = isCuratedRestaurant(restaurant.id) ? 5 : 0;

  const total = quality + authenticity + convenience + timing + curation;

  return {
    quality,
    authenticity,
    convenience,
    timing,
    curation,
    total: Math.round(total)
  };
}

/**
 * Quality Score: Rating × review count weight
 * 4.5★ + 1000+ reviews = 30 pts (maximum)
 * 4.0★ + 100+ reviews = 20 pts
 * 3.5★ + 50+ reviews = 10 pts
 */
function calculateQualityScore(rating: number, reviewCount: number): number {
  // Rating component (0-15 pts): (rating / 5) × 15
  const ratingScore = (rating / 5) * 15;

  // Review count component (0-15 pts): logarithmic scale
  // 1000+ reviews = 15 pts, 100 reviews = 12 pts, 10 reviews = 6 pts
  const reviewScore = Math.min(15, Math.log10(reviewCount + 1) * 5);

  return ratingScore + reviewScore;
}

/**
 * Authenticity Score: Based on tourist trap score
 * Lower tourist trap score = higher authenticity
 * Score 0 (most authentic) = 25 pts
 * Score 70 (threshold) = 7.5 pts
 * Score 100 (tourist trap) = 0 pts
 */
function calculateAuthenticityScore(touristTrapScore: number): number {
  return (100 - touristTrapScore) / 4;
}

/**
 * Convenience Score: Distance from route + route progression matching meal type
 *
 * Distance component (0-20 pts):
 *   <100m = 20 pts, 100-200m = 15 pts, 200-300m = 10 pts, 300-500m = 5 pts, >500m = 2 pts
 *
 * Route Progression component (0-5 pts):
 *   Breakfast: bonus for restaurants near START of route (0-33% progression)
 *   Lunch: bonus for restaurants near MIDDLE of route (33-66% progression)
 *   Dinner: bonus for restaurants near END of route (66-100% progression)
 *
 * This ensures dinner recommendations don't send you back to the starting point!
 */
function calculateConvenienceScore(
  coordinates: { latitude: number; longitude: number },
  routePath: RoutePath,
  mealType?: 'breakfast' | 'lunch' | 'dinner' | 'snack'
): number {
  const nearest = findNearestRoutePoint(coordinates, routePath);

  if (!nearest) return 0;

  const distance = nearest.distance;

  // Distance component (0-20 pts) - slightly reduced to make room for progression bonus
  let distanceScore = 0;
  if (distance < 100) distanceScore = 20;
  else if (distance < 200) distanceScore = 15;
  else if (distance < 300) distanceScore = 10;
  else if (distance < 500) distanceScore = 5;
  else distanceScore = 2;

  // Route progression component (0-5 pts) - only if mealType provided
  let progressionScore = 0;
  if (mealType && routePath.points.length > 0) {
    // Find the index of the nearest point to determine route progression
    const nearestIndex = routePath.points.findIndex(
      p => p.coordinates.latitude === nearest.point.coordinates.latitude &&
           p.coordinates.longitude === nearest.point.coordinates.longitude
    );

    if (nearestIndex !== -1) {
      // Calculate route progression (0 = start, 1 = end)
      const progression = nearestIndex / (routePath.points.length - 1);

      // Award bonus based on meal type and route progression alignment
      if (mealType === 'breakfast') {
        // Prefer restaurants in first third of route (0-33%)
        if (progression <= 0.33) progressionScore = 5;
        else if (progression <= 0.50) progressionScore = 3;
        else progressionScore = 1; // Penalize restaurants near end for breakfast
      } else if (mealType === 'lunch') {
        // Prefer restaurants in middle third of route (33-66%)
        if (progression >= 0.33 && progression <= 0.66) progressionScore = 5;
        else if (progression >= 0.20 && progression <= 0.80) progressionScore = 3;
        else progressionScore = 1;
      } else if (mealType === 'dinner') {
        // Prefer restaurants in last third of route (66-100%)
        if (progression >= 0.66) progressionScore = 5;
        else if (progression >= 0.50) progressionScore = 3;
        else progressionScore = 1; // Penalize restaurants near start for dinner
      }
    }
  }

  return distanceScore + progressionScore;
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
  // Check cuisine types for breakfast indicators
  if (mealType === 'breakfast') {
    const breakfastTypes = ['cafe', 'bakery', 'breakfast'];
    if (restaurant.cuisineTypes.some(type =>
      breakfastTypes.some(bt => type.toLowerCase().includes(bt))
    )) {
      score += 5;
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
