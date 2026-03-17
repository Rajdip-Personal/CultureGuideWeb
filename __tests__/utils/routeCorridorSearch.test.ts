import { getRouteBoundingBox, filterByRouteProximity } from '../../utils/routeCorridorSearch';
import { RoutePath, Restaurant } from '../../types';

function makeRoute(points: Array<{ lat: number; lon: number; id?: string }>): RoutePath {
  return {
    points: points.map((p, i) => ({
      coordinates: { latitude: p.lat, longitude: p.lon },
      attractionId: p.id || `point-${i}`,
      estimatedTime: '10:00 AM',
      type: 'attraction' as const,
    })),
    totalDistance: 1000,
    estimatedDuration: 30,
  };
}

function makeRestaurant(lat: number, lon: number, name = 'Test'): Restaurant {
  return {
    id: name.toLowerCase(),
    name,
    address: '123 Test St',
    cityId: 'paris',
    coordinates: { latitude: lat, longitude: lon },
    rating: 4.0,
    reviewCount: 100,
    priceLevel: 2,
    cuisineTypes: ['French'],
    isOpenNow: true,
    famousFor: [],
    safeDishes: { vegetarian: [], vegan: [], glutenFree: [], dairyFree: [], nutFree: [], noBeef: [], halal: [], kosher: [] },
  };
}

describe('getRouteBoundingBox', () => {
  test('single point creates box with buffer', () => {
    const route = makeRoute([{ lat: 48.8566, lon: 2.3522 }]);
    const bbox = getRouteBoundingBox(route, 400);
    expect(bbox.north).toBeGreaterThan(48.8566);
    expect(bbox.south).toBeLessThan(48.8566);
    expect(bbox.east).toBeGreaterThan(2.3522);
    expect(bbox.west).toBeLessThan(2.3522);
  });

  test('two points creates box encompassing both with buffer', () => {
    const route = makeRoute([
      { lat: 48.85, lon: 2.33 },
      { lat: 48.87, lon: 2.37 },
    ]);
    const bbox = getRouteBoundingBox(route, 400);
    expect(bbox.north).toBeGreaterThan(48.87);
    expect(bbox.south).toBeLessThan(48.85);
    expect(bbox.east).toBeGreaterThan(2.37);
    expect(bbox.west).toBeLessThan(2.33);
  });

  test('empty route throws error', () => {
    const route = makeRoute([]);
    expect(() => getRouteBoundingBox(route)).toThrow('Cannot create bounding box for empty route');
  });

  test('larger buffer creates wider box', () => {
    const route = makeRoute([{ lat: 48.85, lon: 2.35 }]);
    const small = getRouteBoundingBox(route, 200);
    const large = getRouteBoundingBox(route, 800);
    expect(large.north - large.south).toBeGreaterThan(small.north - small.south);
  });

  test('default buffer is 400m', () => {
    const route = makeRoute([{ lat: 48.85, lon: 2.35 }]);
    const bbox = getRouteBoundingBox(route);
    // 400m ≈ 0.0036 degrees latitude
    expect(bbox.north - 48.85).toBeCloseTo(0.0036, 3);
  });
});

describe('filterByRouteProximity', () => {
  test('route with < 2 points returns all restaurants unfiltered', () => {
    const route = makeRoute([{ lat: 48.85, lon: 2.35 }]);
    const restaurants = [
      makeRestaurant(0, 0, 'Far Away'),
      makeRestaurant(48.85, 2.35, 'Close'),
    ];
    const result = filterByRouteProximity(restaurants, route);
    expect(result).toHaveLength(2); // All returned unfiltered
  });

  test('filters restaurants outside corridor', () => {
    // Route from (48.85, 2.33) to (48.85, 2.37)
    const route = makeRoute([
      { lat: 48.85, lon: 2.33 },
      { lat: 48.85, lon: 2.37 },
    ]);

    const restaurants = [
      makeRestaurant(48.8501, 2.35, 'On Route'),      // Very close to route
      makeRestaurant(48.90, 2.35, 'Far North'),        // ~5.5km north - should be filtered
    ];

    const result = filterByRouteProximity(restaurants, route, 350);
    expect(result.some(r => r.name === 'On Route')).toBe(true);
    expect(result.some(r => r.name === 'Far North')).toBe(false);
  });

  test('restaurant on route segment passes', () => {
    const route = makeRoute([
      { lat: 48.85, lon: 2.33 },
      { lat: 48.85, lon: 2.37 },
    ]);

    // Midpoint of route
    const restaurants = [makeRestaurant(48.85, 2.35, 'Midpoint')];
    const result = filterByRouteProximity(restaurants, route, 100);
    expect(result).toHaveLength(1);
  });

  test('uses default maxMeters of 350', () => {
    const route = makeRoute([
      { lat: 48.85, lon: 2.33 },
      { lat: 48.85, lon: 2.37 },
    ]);

    // ~200m north of route (within default 350m)
    const restaurants = [makeRestaurant(48.8518, 2.35, 'Nearby')];
    const result = filterByRouteProximity(restaurants, route);
    expect(result).toHaveLength(1);
  });
});
