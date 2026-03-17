/**
 * Score Explanations Utility
 *
 * Generates human-readable explanations for each score component
 * of the restaurant context scoring system.
 */

import { EnhancedRestaurant, RoutePath } from '../types';

export type ScoreCategory = 'quality' | 'authenticity' | 'convenience' | 'timing' | 'curation';

/**
 * Get human-readable explanation for a score component
 */
export function getScoreExplanation(
  category: ScoreCategory,
  score: number,
  restaurant: EnhancedRestaurant,
  routePath?: RoutePath
): string {
  switch (category) {
    case 'quality':
      return getQualityExplanation(restaurant, score);

    case 'authenticity':
      return getAuthenticityExplanation(restaurant, score);

    case 'convenience':
      return getConvenienceExplanation(restaurant, score);

    case 'timing':
      return getTimingExplanation(restaurant, score);

    case 'curation':
      return getCurationExplanation(restaurant, score);

    default:
      return 'Score explanation not available';
  }
}

/**
 * Quality score explanation (0-25 points)
 * Based on rating and review count
 */
function getQualityExplanation(restaurant: EnhancedRestaurant, score: number): string {
  const rating = restaurant.rating;
  const reviewCount = restaurant.reviewCount;

  if (score >= 23) {
    return `Excellent: ${rating.toFixed(1)}★ rating with ${reviewCount.toLocaleString()} reviews`;
  } else if (score >= 20) {
    return `Very good: ${rating.toFixed(1)}★ rating with ${reviewCount.toLocaleString()} reviews`;
  } else if (score >= 16) {
    return `Good: ${rating.toFixed(1)}★ rating with ${reviewCount.toLocaleString()} reviews`;
  } else if (score >= 12) {
    return `Above average: ${rating.toFixed(1)}★ rating with ${reviewCount.toLocaleString()} reviews`;
  } else {
    return `${rating.toFixed(1)}★ rating with ${reviewCount.toLocaleString()} reviews`;
  }
}

/**
 * Authenticity score explanation (0-20 points)
 * Based on tourist trap score (inverted)
 */
function getAuthenticityExplanation(restaurant: EnhancedRestaurant, score: number): string {
  const touristTrapScore = restaurant.insights?.touristTrapAnalysis.score || 50;

  if (touristTrapScore < 20) {
    return 'Authentic hidden gem, rarely visited by tourists';
  } else if (touristTrapScore < 30) {
    return 'Authentic local spot, not a tourist trap';
  } else if (touristTrapScore < 50) {
    return 'Mostly frequented by locals';
  } else if (touristTrapScore < 70) {
    return 'Popular with both locals and tourists';
  } else if (touristTrapScore < 80) {
    return 'Tourist-oriented location, quality may vary';
  } else {
    return 'Tourist trap - proceed with caution';
  }
}

/**
 * Convenience score explanation (0-43 points)
 * Based on distance from route
 */
function getConvenienceExplanation(restaurant: EnhancedRestaurant, score: number): string {
  const walkTime = restaurant.routeContext.walkTime;
  const routeFit = restaurant.routeContext.routeFit;

  if (walkTime <= 2) {
    return `Very close: ${routeFit}`;
  } else if (walkTime <= 5) {
    return `Close: ${walkTime} min walk from your route`;
  } else if (walkTime <= 10) {
    return `Nearby: ${walkTime} min walk from your route`;
  } else if (walkTime <= 15) {
    return `Moderate distance: ${walkTime} min walk from your route`;
  } else {
    return `Far: ${walkTime} min walk from your route`;
  }
}

/**
 * Timing score explanation (0-15 points)
 * Based on opening hours and meal type match
 */
function getTimingExplanation(restaurant: EnhancedRestaurant, score: number): string {
  const isOpenNow = restaurant.isOpenNow;
  const mealType = restaurant.mealType;

  if (!mealType) {
    return 'Timing information not available';
  }

  const mealTypeLabel = getMealTypeLabel(mealType);

  if (score >= 12) {
    return `Perfect timing: Open now and ideal for ${mealTypeLabel}`;
  } else if (score >= 10) {
    return `Good timing: Matches meal type (${mealTypeLabel})`;
  } else if (score >= 7) {
    return `Acceptable: ${isOpenNow ? 'Open now' : 'May not be open'}, ${mealTypeLabel}`;
  } else if (score >= 4) {
    return `Timing may not be ideal for ${mealType}`;
  } else {
    return `Poor timing: Likely closed or not suitable for ${mealType}`;
  }
}

/**
 * Curation score explanation (0-5 points)
 * Based on data source
 */
function getCurationExplanation(restaurant: EnhancedRestaurant, score: number): string {
  const source = restaurant.insights?.source;

  if (source === 'manual') {
    return 'Manually curated by local experts';
  } else if (source === 'cache') {
    return 'Verified by previous travelers';
  } else if (source === 'ai') {
    return 'AI-generated based on review analysis';
  } else if (score > 0) {
    return 'Selected based on quality metrics';
  } else {
    return 'Algorithmically selected from available options';
  }
}

/**
 * Get display label for meal type
 */
function getMealTypeLabel(mealType: string): string {
  switch (mealType) {
    case 'breakfast':
      return 'breakfast';
    case 'lunch':
      return 'lunch';
    case 'dinner':
      return 'dinner';
    case 'snack':
      return 'snack';
    default:
      return 'meal';
  }
}

/**
 * Get a short summary of why this restaurant was recommended
 * Useful for tooltips or quick explanations
 */
export function getRecommendationSummary(
  restaurant: EnhancedRestaurant,
  scoreBreakdown: {
    quality: number;
    authenticity: number;
    convenience: number;
    timing: number;
    curation: number;
  }
): string {
  const strengths: string[] = [];

  // Find top 2-3 strengths
  if (scoreBreakdown.quality >= 26) {
    strengths.push('excellent ratings');
  }

  if (scoreBreakdown.authenticity >= 20) {
    strengths.push('authentic local spot');
  }

  if (scoreBreakdown.convenience >= 20) {
    strengths.push('very convenient location');
  }

  if (scoreBreakdown.timing >= 12) {
    strengths.push('perfect timing');
  }

  if (scoreBreakdown.curation >= 4) {
    strengths.push('expertly curated');
  }

  if (strengths.length === 0) {
    return 'Recommended based on your itinerary';
  } else if (strengths.length === 1) {
    return `Recommended for ${strengths[0]}`;
  } else if (strengths.length === 2) {
    return `Recommended for ${strengths[0]} and ${strengths[1]}`;
  } else {
    // Take top 2
    return `Recommended for ${strengths[0]}, ${strengths[1]}, and more`;
  }
}

/**
 * Get a color indicator based on score value
 * Useful for visual feedback
 */
export function getScoreColor(score: number, maxScore: number): string {
  const percentage = (score / maxScore) * 100;

  if (percentage >= 90) {
    return '#34C759'; // Green - Excellent
  } else if (percentage >= 75) {
    return '#007AFF'; // Blue - Very Good
  } else if (percentage >= 60) {
    return '#FFB800'; // Yellow - Good
  } else if (percentage >= 40) {
    return '#FF9500'; // Orange - Fair
  } else {
    return '#FF3B30'; // Red - Poor
  }
}

/**
 * Get a text label for overall score
 */
export function getScoreLabel(totalScore: number): string {
  if (totalScore >= 90) {
    return 'Excellent Match';
  } else if (totalScore >= 80) {
    return 'Great Match';
  } else if (totalScore >= 70) {
    return 'Good Match';
  } else if (totalScore >= 60) {
    return 'Decent Match';
  } else if (totalScore >= 50) {
    return 'Fair Match';
  } else {
    return 'Acceptable';
  }
}
