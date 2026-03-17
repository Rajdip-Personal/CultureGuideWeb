import { Restaurant } from '../types';
import { PARIS_LANDMARKS, Landmark } from '../data/landmarks/paris';
import { ROME_LANDMARKS } from '../data/landmarks/rome';
import { VENICE_LANDMARKS } from '../data/landmarks/venice';
import { calculateDistance } from './routePathGenerator';

const LANDMARKS_BY_CITY: Record<string, Landmark[]> = {
  paris: PARIS_LANDMARKS,
  rome: ROME_LANDMARKS,
  venice: VENICE_LANDMARKS,
};

/**
 * Tourist Trap Detector
 *
 * Scores restaurants on likelihood of being tourist traps (0-100)
 * Higher score = More likely tourist trap = FILTER OUT
 *
 * Scoring Formula: Proximity + Price Penalty - Quality Bonus
 *
 * Threshold: Filter out restaurants with score > 70
 */

const TOURIST_TRAP_THRESHOLD = 70;

export interface TouristTrapAnalysis {
  score: number;
  isTouristTrap: boolean;
  factors: {
    landmarkProximity: number;
    nearestLandmark: string | null;
    distanceToLandmark: number | null;
    priceRatingPenalty: number;
    qualityBonus: number;
  };
  reason?: string;
}

/**
 * Calculate tourist trap score for a restaurant
 * Returns score 0-100 (higher = more likely tourist trap)
 */
export function calculateTouristTrapScore(
  restaurant: Restaurant,
  cityId: string = 'paris'
): TouristTrapAnalysis {
  console.log('[touristTrapDetector] Analyzing:', restaurant.name);

  // Find nearest landmark
  const landmarks = LANDMARKS_BY_CITY[cityId] || [];
  const nearestLandmark = findNearestLandmark(restaurant.coordinates, landmarks);

  // Calculate individual factor scores
  const landmarkProximity = scoreLandmarkProximity(
    nearestLandmark?.distance || 10000
  );

  const priceRatingPenalty = scorePriceRating(
    restaurant.priceLevel,
    restaurant.rating,
    nearestLandmark?.distance || 10000
  );

  const qualityBonus = scoreQuality(
    restaurant.rating,
    restaurant.reviewCount,
    nearestLandmark?.distance || 10000
  );

  // Calculate composite score
  const score = Math.max(
    0,
    Math.min(
      100,
      landmarkProximity + priceRatingPenalty - qualityBonus
    )
  );

  const isTouristTrap = score > TOURIST_TRAP_THRESHOLD;

  let reason: string | undefined;
  if (isTouristTrap) {
    if (nearestLandmark && nearestLandmark.distance < 100) {
      reason = `Very close to ${nearestLandmark.name} (${Math.round(nearestLandmark.distance)}m) with mediocre ratings`;
    } else if (priceRatingPenalty > 20) {
      reason = `High price but only ${restaurant.rating}★ rating`;
    } else {
      reason = `Combination of proximity, price, and quality factors`;
    }
  }

  console.log('[touristTrapDetector] Score:', score, isTouristTrap ? '❌ TOURIST TRAP' : '✅ AUTHENTIC');

  return {
    score,
    isTouristTrap,
    factors: {
      landmarkProximity,
      nearestLandmark: nearestLandmark?.name || null,
      distanceToLandmark: nearestLandmark?.distance || null,
      priceRatingPenalty,
      qualityBonus
    },
    reason
  };
}

/**
 * Score based on proximity to major landmarks
 * Closer to landmarks = higher score (more suspicious)
 *
 * 0-50m: 40 pts (directly adjacent)
 * 50-100m: 30 pts (very close)
 * 100-200m: 20 pts (close)
 * 200-500m: 10 pts (nearby)
 * 500m+: 0 pts (far enough)
 */
function scoreLandmarkProximity(distanceMeters: number): number {
  if (distanceMeters < 50) return 40;
  if (distanceMeters < 100) return 30;
  if (distanceMeters < 200) return 20;
  if (distanceMeters < 500) return 10;
  return 0;
}

/**
 * Score based on price-to-rating ratio
 * High price + mediocre rating near landmarks = tourist trap
 *
 * Expensive (€€€€) + rating < 4.3: 25 pts
 * Expensive + rating < 4.5: 15 pts
 * Very expensive (€€€€): 10 pts baseline
 * Cheap (€, €€): 0 pts (price not suspicious)
 */
function scorePriceRating(
  priceLevel: number,
  rating: number,
  distanceToLandmark: number
): number {
  // Only penalize if near a landmark (< 500m)
  if (distanceToLandmark > 500) return 0;

  // High price + poor rating = major red flag
  if (priceLevel >= 3) {
    if (rating < 4.0) return 30;
    if (rating < 4.3) return 25;
    if (rating < 4.5) return 15;
    return 10; // Expensive baseline
  }

  // Very expensive always gets some penalty near landmarks
  if (priceLevel >= 4) {
    return 10;
  }

  // Moderate and cheap restaurants get no penalty
  return 0;
}

/**
 * Quality bonus (negative score = reduces tourist trap score)
 * Excellent restaurants get benefit of the doubt
 *
 * NEGATIVE values reduce the overall score:
 * - 4.6★ + 1000+ reviews: -40 pts (clearly excellent)
 * - 4.5★ + 500+ reviews: -30 pts (very good)
 * - 4.4★ + 200+ reviews: -20 pts (good)
 * - 4.3★ + 100+ reviews: -10 pts (decent)
 * - Otherwise: 0-10 pts penalty for poor quality
 */
function scoreQuality(
  rating: number,
  reviewCount: number,
  distanceToLandmark: number
): number {
  // Excellent quality near landmarks = authentic hidden gem
  if (rating >= 4.6 && reviewCount >= 1000) return 40; // Bonus!
  if (rating >= 4.5 && reviewCount >= 500) return 30;
  if (rating >= 4.4 && reviewCount >= 200) return 20;
  if (rating >= 4.3 && reviewCount >= 100) return 10;

  // Poor quality near landmarks = tourist trap indicator
  if (distanceToLandmark < 200 && rating < 4.0) return -10; // Penalty
  if (distanceToLandmark < 200 && rating < 4.2) return -5; // Small penalty

  return 0;
}

/**
 * Find nearest landmark to a coordinate
 */
function findNearestLandmark(
  coordinate: { latitude: number; longitude: number },
  landmarks: Array<{
    id: string;
    name: string;
    coordinates: { latitude: number; longitude: number };
    touristMagnitude: number;
  }>
): { name: string; distance: number; magnitude: number } | null {
  if (landmarks.length === 0) return null;

  let nearest = landmarks[0];
  let minDistance = calculateDistance(coordinate, nearest.coordinates);

  for (const landmark of landmarks) {
    const distance = calculateDistance(coordinate, landmark.coordinates);
    if (distance < minDistance) {
      minDistance = distance;
      nearest = landmark;
    }
  }

  return {
    name: nearest.name,
    distance: minDistance,
    magnitude: nearest.touristMagnitude
  };
}

/**
 * Batch analyze multiple restaurants
 * Returns restaurants with tourist trap scores attached
 */
export function analyzeRestaurants(
  restaurants: Restaurant[],
  cityId: string = 'paris'
): Array<Restaurant & { touristTrapScore: number; touristTrapAnalysis: TouristTrapAnalysis }> {
  console.log('[touristTrapDetector] Analyzing', restaurants.length, 'restaurants');

  const analyzed = restaurants.map(restaurant => {
    const analysis = calculateTouristTrapScore(restaurant, cityId);
    return {
      ...restaurant,
      touristTrapScore: analysis.score,
      touristTrapAnalysis: analysis
    };
  });

  const filtered = analyzed.filter(r => !r.touristTrapAnalysis.isTouristTrap).length;
  const blocked = analyzed.length - filtered;

  console.log('[touristTrapDetector] Results:', filtered, 'authentic /', blocked, 'tourist traps filtered');

  return analyzed;
}

/**
 * Filter out tourist traps from restaurant list
 * Returns only authentic restaurants (score <= threshold)
 */
export function filterTouristTraps(
  restaurants: Array<Restaurant & { touristTrapScore: number }>,
  threshold: number = TOURIST_TRAP_THRESHOLD
): Restaurant[] {
  return restaurants.filter(r => r.touristTrapScore <= threshold);
}

/**
 * Get statistics about tourist trap filtering
 */
export function getTouristTrapStats(
  restaurants: Array<Restaurant & { touristTrapScore: number; touristTrapAnalysis: TouristTrapAnalysis }>
): {
  total: number;
  authentic: number;
  touristTraps: number;
  averageScore: number;
  scoreDistribution: Record<string, number>;
} {
  const total = restaurants.length;
  const touristTraps = restaurants.filter(r => r.touristTrapAnalysis.isTouristTrap).length;
  const authentic = total - touristTraps;

  const averageScore =
    restaurants.reduce((sum, r) => sum + r.touristTrapScore, 0) / total;

  // Score distribution buckets
  const scoreDistribution = {
    '0-20 (Excellent)': restaurants.filter(r => r.touristTrapScore <= 20).length,
    '21-40 (Good)': restaurants.filter(r => r.touristTrapScore > 20 && r.touristTrapScore <= 40).length,
    '41-60 (Moderate)': restaurants.filter(r => r.touristTrapScore > 40 && r.touristTrapScore <= 60).length,
    '61-70 (Risky)': restaurants.filter(r => r.touristTrapScore > 60 && r.touristTrapScore <= 70).length,
    '71-100 (Tourist Trap)': restaurants.filter(r => r.touristTrapScore > 70).length
  };

  return {
    total,
    authentic,
    touristTraps,
    averageScore: Math.round(averageScore),
    scoreDistribution
  };
}
