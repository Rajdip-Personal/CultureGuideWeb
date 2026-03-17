import { ROME_LANDMARKS } from '../../data/landmarks/rome';
import { VENICE_LANDMARKS } from '../../data/landmarks/venice';
import { calculateTouristTrapScore } from '../../utils/touristTrapDetector';
import { Restaurant } from '../../types';

describe('Rome landmarks', () => {
  test('exports 10 landmarks', () => {
    expect(ROME_LANDMARKS.length).toBe(10);
  });

  test('each landmark has valid Rome coordinates (lat 41-42)', () => {
    for (const landmark of ROME_LANDMARKS) {
      expect(landmark.coordinates.latitude).toBeGreaterThanOrEqual(41);
      expect(landmark.coordinates.latitude).toBeLessThanOrEqual(42);
      expect(landmark.coordinates.longitude).toBeGreaterThanOrEqual(12);
      expect(landmark.coordinates.longitude).toBeLessThanOrEqual(13);
    }
  });

  test('each landmark has required fields', () => {
    for (const landmark of ROME_LANDMARKS) {
      expect(landmark.id).toBeTruthy();
      expect(landmark.name).toBeTruthy();
      expect(landmark.aliases.length).toBeGreaterThan(0);
      expect(landmark.touristMagnitude).toBeGreaterThanOrEqual(0);
      expect(landmark.touristMagnitude).toBeLessThanOrEqual(100);
    }
  });

  test('Colosseum is included with magnitude 100', () => {
    const colosseum = ROME_LANDMARKS.find(l => l.name.includes('Colosseum'));
    expect(colosseum).toBeDefined();
    expect(colosseum!.touristMagnitude).toBe(100);
  });
});

describe('Venice landmarks', () => {
  test('exports 10 landmarks', () => {
    expect(VENICE_LANDMARKS.length).toBe(10);
  });

  test('each landmark has valid Venice coordinates (lat 45-46)', () => {
    for (const landmark of VENICE_LANDMARKS) {
      expect(landmark.coordinates.latitude).toBeGreaterThanOrEqual(45);
      expect(landmark.coordinates.latitude).toBeLessThanOrEqual(46);
      expect(landmark.coordinates.longitude).toBeGreaterThanOrEqual(12);
      expect(landmark.coordinates.longitude).toBeLessThanOrEqual(13);
    }
  });

  test('each landmark has required fields', () => {
    for (const landmark of VENICE_LANDMARKS) {
      expect(landmark.id).toBeTruthy();
      expect(landmark.name).toBeTruthy();
      expect(landmark.aliases.length).toBeGreaterThan(0);
      expect(landmark.touristMagnitude).toBeGreaterThanOrEqual(0);
      expect(landmark.touristMagnitude).toBeLessThanOrEqual(100);
    }
  });

  test("St. Mark's Square is included with magnitude 100", () => {
    const stMarks = VENICE_LANDMARKS.find(l => l.name.includes("Mark"));
    expect(stMarks).toBeDefined();
    expect(stMarks!.touristMagnitude).toBe(100);
  });
});

describe('touristTrapDetector uses city-specific landmarks', () => {
  const makeRestaurant = (lat: number, lon: number, overrides?: Partial<Restaurant>): Restaurant => ({
    id: 'test',
    name: 'Test Restaurant',
    address: '123 Test St',
    cityId: 'paris',
    coordinates: { latitude: lat, longitude: lon },
    rating: 3.8,
    reviewCount: 50,
    priceLevel: 3,
    cuisineTypes: ['Italian'],
    isOpenNow: true,
    famousFor: [],
    safeDishes: { vegetarian: [], vegan: [], glutenFree: [], dairyFree: [], nutFree: [], noBeef: [], halal: [], kosher: [] },
    ...overrides,
  });

  test('detects tourist trap near Colosseum in Rome', () => {
    // 30m from Colosseum (41.8902, 12.4922), expensive, low rating
    const restaurant = makeRestaurant(41.8904, 12.4924, { priceLevel: 4, rating: 3.5, reviewCount: 30 });
    const result = calculateTouristTrapScore(restaurant, 'rome');
    expect(result.factors.nearestLandmark).toBe('Colosseum');
    expect(result.factors.landmarkProximity).toBeGreaterThan(0);
  });

  test('detects tourist trap near St. Mark\'s Square in Venice', () => {
    // Near St. Mark's Square (45.4343, 12.3388)
    const restaurant = makeRestaurant(45.4344, 12.3389, { priceLevel: 4, rating: 3.5, reviewCount: 20 });
    const result = calculateTouristTrapScore(restaurant, 'venice');
    expect(result.factors.nearestLandmark).toBe("St. Mark's Square");
    expect(result.factors.landmarkProximity).toBeGreaterThan(0);
  });

  test('returns no landmark for unknown city', () => {
    const restaurant = makeRestaurant(0, 0);
    const result = calculateTouristTrapScore(restaurant, 'tokyo');
    expect(result.factors.nearestLandmark).toBeNull();
    expect(result.factors.landmarkProximity).toBe(0);
  });
});
