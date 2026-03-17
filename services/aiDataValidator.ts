/**
 * AI Data Validator
 *
 * Validates AI-generated restaurant data quality before caching.
 * Checks structural integrity, geographic bounds, and logical consistency.
 *
 * Usage: Only runs on fresh AI generation (Tier 3), never on cached data.
 */

import { EnhancedRestaurant } from '../types';

export interface ValidationResult {
  isValid: boolean;
  score: number;                    // 0-100 confidence score
  issues: ValidationIssue[];
  warnings: ValidationWarning[];
  passedChecks: string[];
}

export interface ValidationIssue {
  restaurantId: string;
  restaurantName: string;
  type: 'missing_field' | 'invalid_coordinates' | 'out_of_bounds' | 'suspicious_data';
  field: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface ValidationWarning {
  restaurantId: string;
  restaurantName: string;
  message: string;
}

// Venice bounding box constants
const VENICE_BOUNDS = {
  minLat: 45.40,
  maxLat: 45.46,
  minLon: 12.30,
  maxLon: 12.36
};

// Validation thresholds
const MIN_VALID_RESTAURANTS = 3;        // Minimum to consider generation successful
const MIN_CONFIDENCE_SCORE = 60;        // Below this, flag as low quality
const MAX_TOURIST_TRAP_RECOMMENDED = 70; // Don't recommend above this

/**
 * Validate AI-generated restaurant data
 *
 * @param restaurants - AI-generated restaurants to validate
 * @param cityId - City identifier (used for geographic bounds checking)
 * @returns ValidationResult with score, issues, and warnings
 */
export function validateAIGeneratedRestaurants(
  restaurants: EnhancedRestaurant[],
  cityId: string
): ValidationResult {
  console.log(`[AIValidator] Starting validation for cityId=${cityId}, count=${restaurants.length}`);

  const issues: ValidationIssue[] = [];
  const warnings: ValidationWarning[] = [];
  const passedChecks: string[] = [];

  // Early exit if no restaurants
  if (restaurants.length === 0) {
    console.log('[AIValidator] No restaurants to validate');
    return {
      isValid: false,
      score: 0,
      issues: [{
        restaurantId: 'none',
        restaurantName: 'N/A',
        type: 'suspicious_data',
        field: 'restaurants',
        message: 'No restaurants generated',
        severity: 'error'
      }],
      warnings: [],
      passedChecks: []
    };
  }

  // Check if enough restaurants were generated
  if (restaurants.length < MIN_VALID_RESTAURANTS) {
    issues.push({
      restaurantId: 'overall',
      restaurantName: 'N/A',
      type: 'suspicious_data',
      field: 'count',
      message: `Only ${restaurants.length} restaurants (need ${MIN_VALID_RESTAURANTS})`,
      severity: 'error'
    });
  } else {
    passedChecks.push(`Generated ${restaurants.length} restaurants (>= ${MIN_VALID_RESTAURANTS})`);
  }

  // Validate each restaurant
  let structuralErrorCount = 0;
  let geographicErrorCount = 0;

  for (const restaurant of restaurants) {
    const rid = restaurant.id || 'unknown';
    const rname = restaurant.name || 'Unknown Restaurant';

    // ========== STRUCTURAL CHECKS ==========
    // Has required fields: name, address, coordinates, rating, cuisineTypes
    if (!restaurant.name) {
      issues.push({
        restaurantId: rid,
        restaurantName: rname,
        type: 'missing_field',
        field: 'name',
        message: 'Missing restaurant name',
        severity: 'error'
      });
      structuralErrorCount++;
    }

    if (!restaurant.address) {
      issues.push({
        restaurantId: rid,
        restaurantName: rname,
        type: 'missing_field',
        field: 'address',
        message: 'Missing address',
        severity: 'error'
      });
      structuralErrorCount++;
    }

    if (!restaurant.coordinates || typeof restaurant.coordinates.latitude !== 'number' || typeof restaurant.coordinates.longitude !== 'number') {
      issues.push({
        restaurantId: rid,
        restaurantName: rname,
        type: 'invalid_coordinates',
        field: 'coordinates',
        message: 'Missing or invalid coordinates',
        severity: 'error'
      });
      structuralErrorCount++;
    } else {
      passedChecks.push(`${rname}: Valid coordinates`);
    }

    // Rating is between 0-5
    if (typeof restaurant.rating !== 'number' || restaurant.rating < 0 || restaurant.rating > 5) {
      issues.push({
        restaurantId: rid,
        restaurantName: rname,
        type: 'suspicious_data',
        field: 'rating',
        message: `Invalid rating: ${restaurant.rating} (must be 0-5)`,
        severity: 'error'
      });
      structuralErrorCount++;
    } else {
      passedChecks.push(`${rname}: Valid rating (${restaurant.rating})`);
    }

    // Review count >= 0
    if (typeof restaurant.reviewCount !== 'number' || restaurant.reviewCount < 0) {
      issues.push({
        restaurantId: rid,
        restaurantName: rname,
        type: 'suspicious_data',
        field: 'reviewCount',
        message: `Invalid review count: ${restaurant.reviewCount}`,
        severity: 'error'
      });
      structuralErrorCount++;
    }

    // Tourist trap score is between 0-100
    if (restaurant.insights?.touristTrapAnalysis) {
      const score = restaurant.insights.touristTrapAnalysis.score;
      if (typeof score !== 'number' || score < 0 || score > 100) {
        issues.push({
          restaurantId: rid,
          restaurantName: rname,
          type: 'suspicious_data',
          field: 'touristTrapScore',
          message: `Invalid tourist trap score: ${score} (must be 0-100)`,
          severity: 'error'
        });
        structuralErrorCount++;
      } else {
        passedChecks.push(`${rname}: Valid tourist trap score (${score})`);
      }
    }

    // Meal type is valid
    if (restaurant.mealType && !['breakfast', 'lunch', 'dinner', 'snack'].includes(restaurant.mealType)) {
      issues.push({
        restaurantId: rid,
        restaurantName: rname,
        type: 'suspicious_data',
        field: 'mealType',
        message: `Invalid meal type: ${restaurant.mealType}`,
        severity: 'error'
      });
      structuralErrorCount++;
    }

    // ========== GEOGRAPHIC CHECKS (Venice only) ==========
    if (cityId.toLowerCase().includes('venice') && restaurant.coordinates) {
      const { latitude, longitude } = restaurant.coordinates;
      const inBounds =
        latitude >= VENICE_BOUNDS.minLat &&
        latitude <= VENICE_BOUNDS.maxLat &&
        longitude >= VENICE_BOUNDS.minLon &&
        longitude <= VENICE_BOUNDS.maxLon;

      if (!inBounds) {
        console.log(`[AIValidator] Restaurant "${rname}" coordinates outside Venice bounds: ${latitude.toFixed(4)},${longitude.toFixed(4)}`);
        issues.push({
          restaurantId: rid,
          restaurantName: rname,
          type: 'out_of_bounds',
          field: 'coordinates',
          message: `Coordinates outside Venice bounds (${latitude.toFixed(4)},${longitude.toFixed(4)})`,
          severity: 'error'
        });
        geographicErrorCount++;
      } else {
        passedChecks.push(`${rname}: Within Venice bounds`);
      }
    }

    // ========== LOGICAL CHECKS (warnings only) ==========
    // High tourist trap score
    if (restaurant.insights?.touristTrapAnalysis?.score > MAX_TOURIST_TRAP_RECOMMENDED) {
      warnings.push({
        restaurantId: rid,
        restaurantName: rname,
        message: `High tourist trap score (${restaurant.insights.touristTrapAnalysis.score}), may not be authentic`
      });
    }

    // Perfect rating with very few reviews
    if (restaurant.rating === 5.0 && restaurant.reviewCount < 10) {
      warnings.push({
        restaurantId: rid,
        restaurantName: rname,
        message: 'Perfect rating with very few reviews'
      });
    }

    // Zero walk time (possible geocoding failure)
    if (restaurant.routeContext?.walkTime === 0) {
      warnings.push({
        restaurantId: rid,
        restaurantName: rname,
        message: 'Zero walk time may indicate geocoding failure'
      });
    }

    // Missing signature dish
    if (!restaurant.insights?.signatureDish) {
      warnings.push({
        restaurantId: rid,
        restaurantName: rname,
        message: 'Missing signature dish recommendation'
      });
    }
  }

  // ========== SCORING ==========
  let score = 100;

  // Each structural error: -15 points
  score -= structuralErrorCount * 15;

  // Each geographic error: -20 points
  score -= geographicErrorCount * 20;

  // Each logical warning: -5 points
  score -= warnings.length * 5;

  // Ensure score is in valid range
  score = Math.max(0, Math.min(100, score));

  // Calculate if more than 50% of restaurants have structural failures
  const structuralFailureRate = structuralErrorCount / restaurants.length;

  // Validation passes if:
  // - Score >= MIN_CONFIDENCE_SCORE (60)
  // - No more than 1 geographic error
  // - Less than 50% structural failure rate
  const isValid =
    score >= MIN_CONFIDENCE_SCORE &&
    geographicErrorCount <= 1 &&
    structuralFailureRate < 0.5;

  // Log summary
  console.log(`[AIValidator] Validation complete for cityId=${cityId}`);
  console.log(`[AIValidator] Score=${score}/100 | Errors=${issues.length} | Warnings=${warnings.length}`);
  console.log(`[AIValidator] ${isValid ? 'PASSED' : 'FAILED'} - ${passedChecks.length} checks passed`);

  if (!isValid) {
    console.log(`[AIValidator] Failure reasons: structuralErrors=${structuralErrorCount}, geographicErrors=${geographicErrorCount}, structuralFailureRate=${(structuralFailureRate * 100).toFixed(1)}%`);
  }

  return {
    isValid,
    score,
    issues,
    warnings,
    passedChecks
  };
}
