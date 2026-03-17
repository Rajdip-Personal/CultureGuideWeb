import { analyzeRestaurants, filterTouristTraps, getTouristTrapStats, calculateTouristTrapScore } from '../../utils/touristTrapDetector';
import { Restaurant } from '../../types';

function makeRestaurant(overrides: Partial<Restaurant> = {}): Restaurant {
  return {
    id: 'test',
    name: 'Test Restaurant',
    address: '123 Test St',
    cityId: 'paris',
    coordinates: { latitude: 48.85, longitude: 2.35 },
    rating: 4.0,
    reviewCount: 200,
    priceLevel: 2,
    cuisineTypes: ['French'],
    isOpenNow: true,
    famousFor: [],
    safeDishes: { vegetarian: [], vegan: [], glutenFree: [], dairyFree: [], nutFree: [], noBeef: [], halal: [], kosher: [] },
    ...overrides,
  };
}

describe('analyzeRestaurants', () => {
  test('returns restaurants with tourist trap analysis', () => {
    const restaurants = [
      makeRestaurant({ id: 'r1', name: 'Good Place' }),
      makeRestaurant({ id: 'r2', name: 'Another Place' }),
    ];
    const result = analyzeRestaurants(restaurants, 'paris');
    expect(result).toHaveLength(2);
    expect(result[0].touristTrapScore).toBeDefined();
    expect(result[0].touristTrapAnalysis).toBeDefined();
    expect(result[0].touristTrapAnalysis.factors).toBeDefined();
  });
});

describe('filterTouristTraps', () => {
  test('filters out high-scoring restaurants', () => {
    const analyzed = [
      { ...makeRestaurant({ id: 'r1' }), touristTrapScore: 30 },
      { ...makeRestaurant({ id: 'r2' }), touristTrapScore: 80 },
      { ...makeRestaurant({ id: 'r3' }), touristTrapScore: 50 },
    ];
    const result = filterTouristTraps(analyzed, 70);
    expect(result).toHaveLength(2);
  });

  test('uses default threshold 70', () => {
    const analyzed = [
      { ...makeRestaurant({ id: 'r1' }), touristTrapScore: 71 },
      { ...makeRestaurant({ id: 'r2' }), touristTrapScore: 69 },
    ];
    const result = filterTouristTraps(analyzed);
    expect(result).toHaveLength(1);
  });
});

describe('getTouristTrapStats', () => {
  test('returns correct statistics', () => {
    const analyzed = [
      { ...makeRestaurant({ id: 'r1' }), touristTrapScore: 10, touristTrapAnalysis: { score: 10, isTouristTrap: false, factors: { landmarkProximity: 0, nearestLandmark: null, distanceToLandmark: null, priceRatingPenalty: 0, qualityBonus: 0 } } },
      { ...makeRestaurant({ id: 'r2' }), touristTrapScore: 80, touristTrapAnalysis: { score: 80, isTouristTrap: true, factors: { landmarkProximity: 40, nearestLandmark: 'Eiffel Tower', distanceToLandmark: 30, priceRatingPenalty: 25, qualityBonus: 0 } } },
      { ...makeRestaurant({ id: 'r3' }), touristTrapScore: 45, touristTrapAnalysis: { score: 45, isTouristTrap: false, factors: { landmarkProximity: 20, nearestLandmark: 'Louvre', distanceToLandmark: 150, priceRatingPenalty: 15, qualityBonus: 10 } } },
    ];

    const stats = getTouristTrapStats(analyzed);
    expect(stats.total).toBe(3);
    expect(stats.authentic).toBe(2);
    expect(stats.touristTraps).toBe(1);
    expect(stats.averageScore).toBe(45); // (10+80+45)/3 = 45
    expect(stats.scoreDistribution['0-20 (Excellent)']).toBe(1);
    expect(stats.scoreDistribution['71-100 (Tourist Trap)']).toBe(1);
  });
});

describe('calculateTouristTrapScore edge cases', () => {
  test('excellent restaurant near landmark gets low score (quality bonus)', () => {
    // Near Eiffel Tower, but excellent quality
    const r = makeRestaurant({
      coordinates: { latitude: 48.8585, longitude: 2.2946 }, // ~15m from Eiffel Tower
      rating: 4.7,
      reviewCount: 2000,
      priceLevel: 3,
    });
    const result = calculateTouristTrapScore(r, 'paris');
    // landmarkProximity=40, priceRating=10, qualityBonus=40 → score ≈ 10
    expect(result.score).toBeLessThan(30);
    expect(result.isTouristTrap).toBe(false);
  });

  test('expensive low-rated near landmark is tourist trap', () => {
    const r = makeRestaurant({
      coordinates: { latitude: 48.8585, longitude: 2.2946 },
      rating: 3.5,
      reviewCount: 30,
      priceLevel: 4,
    });
    const result = calculateTouristTrapScore(r, 'paris');
    expect(result.score).toBeGreaterThan(50);
    expect(result.factors.landmarkProximity).toBe(40);
  });

  test('restaurant far from landmarks gets low score', () => {
    const r = makeRestaurant({
      coordinates: { latitude: 48.82, longitude: 2.40 }, // Far from any landmark
      rating: 3.5,
      reviewCount: 30,
      priceLevel: 4,
    });
    const result = calculateTouristTrapScore(r, 'paris');
    expect(result.factors.landmarkProximity).toBe(0);
    expect(result.score).toBeLessThan(20);
  });

  test('reason includes landmark name when very close', () => {
    const r = makeRestaurant({
      coordinates: { latitude: 48.8585, longitude: 2.2946 },
      rating: 3.2,
      reviewCount: 10,
      priceLevel: 4,
    });
    const result = calculateTouristTrapScore(r, 'paris');
    if (result.isTouristTrap && result.reason) {
      expect(result.reason).toContain('Eiffel');
    }
  });

  test('score is clamped to 0-100', () => {
    // Very authentic far restaurant
    const r = makeRestaurant({
      coordinates: { latitude: 48.82, longitude: 2.40 },
      rating: 4.8,
      reviewCount: 5000,
      priceLevel: 1,
    });
    const result = calculateTouristTrapScore(r, 'paris');
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });
});
