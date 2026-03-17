/**
 * OSRM Route Caching Tests
 *
 * Tests that OSRM routes are cached in AsyncStorage with a 30-day TTL,
 * and that stale routes are recovered on network failure.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { storageService } from '../../services/storageService';

// We test the caching helpers directly since fetchOSRMRoute calls external APIs
// The caching functions will be added to routePathGenerator.ts

// Import the caching functions (to be implemented)
import {
  getCachedOSRMRoute,
  cacheOSRMRoute,
  generateOSRMCacheKey,
} from '../../utils/routePathGenerator';

import { ItineraryAttraction, RoutePath } from '../../types';

function makeAttractions(count: number): ItineraryAttraction[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `attraction-${i}`,
    name: `Attraction ${i}`,
    estimatedTime: `${9 + i}:00`,
    estimatedDuration: 60,
    isPlaceholder: false,
    coordinates: {
      latitude: 48.86 + i * 0.005,
      longitude: 2.34 + i * 0.005,
    },
  }));
}

function makeMockRoute(points: number): RoutePath {
  return {
    points: Array.from({ length: points }, (_, i) => ({
      coordinates: { latitude: 48.86 + i * 0.001, longitude: 2.34 + i * 0.001 },
      attractionId: `point-${i}`,
      type: i === 0 ? 'start' as const : i === points - 1 ? 'end' as const : 'transit' as const,
    })),
    totalDistance: 2500,
    estimatedDuration: 30,
    routeSource: 'osrm' as const,
  };
}

describe('OSRM Route Caching', () => {
  beforeEach(() => {
    AsyncStorage.clear();
  });

  it('generateOSRMCacheKey produces deterministic keys from attractions', () => {
    const attractions = makeAttractions(3);
    const key1 = generateOSRMCacheKey('paris', attractions);
    const key2 = generateOSRMCacheKey('paris', attractions);

    expect(key1).toBe(key2);
    expect(key1).toMatch(/^@culture_guide:osrm_route:paris:/);
  });

  it('generateOSRMCacheKey differs for different attractions', () => {
    const a1 = makeAttractions(3);
    const a2 = makeAttractions(4);

    const key1 = generateOSRMCacheKey('paris', a1);
    const key2 = generateOSRMCacheKey('paris', a2);

    expect(key1).not.toBe(key2);
  });

  it('generateOSRMCacheKey differs for different cities', () => {
    const attractions = makeAttractions(3);
    const key1 = generateOSRMCacheKey('paris', attractions);
    const key2 = generateOSRMCacheKey('rome', attractions);

    expect(key1).not.toBe(key2);
  });

  it('cacheOSRMRoute stores route with 30-day TTL', async () => {
    const route = makeMockRoute(5);
    const key = '@culture_guide:osrm_route:paris:test123';

    await cacheOSRMRoute(key, route);

    const raw = await AsyncStorage.getItem(key);
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw!);
    expect(parsed.route).toBeDefined();
    expect(parsed.route.totalDistance).toBe(2500);

    // TTL should be ~30 days from now
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    const ttl = parsed.expiresAt - parsed.cachedAt;
    expect(ttl).toBe(thirtyDaysMs);
  });

  it('getCachedOSRMRoute returns cached route when fresh', async () => {
    const route = makeMockRoute(5);
    const key = '@culture_guide:osrm_route:paris:test123';

    await cacheOSRMRoute(key, route);
    const cached = await getCachedOSRMRoute(key);

    expect(cached).not.toBeNull();
    expect(cached!.totalDistance).toBe(2500);
    expect(cached!.points).toHaveLength(5);
  });

  it('getCachedOSRMRoute returns null when cache does not exist', async () => {
    const cached = await getCachedOSRMRoute('@culture_guide:osrm_route:paris:nonexistent');
    expect(cached).toBeNull();
  });

  it('getCachedOSRMRoute returns null when cache is expired', async () => {
    const key = '@culture_guide:osrm_route:rome:expired';
    const expired = {
      route: makeMockRoute(3),
      cachedAt: Date.now() - 31 * 24 * 60 * 60 * 1000, // 31 days ago
      expiresAt: Date.now() - 1 * 24 * 60 * 60 * 1000, // expired 1 day ago
    };
    await AsyncStorage.setItem(key, JSON.stringify(expired));

    const cached = await getCachedOSRMRoute(key);
    expect(cached).toBeNull();
  });

  it('getCachedOSRMRoute with allowStale=true returns expired cache', async () => {
    const key = '@culture_guide:osrm_route:rome:stale';
    const staleRoute = makeMockRoute(4);
    const expired = {
      route: staleRoute,
      cachedAt: Date.now() - 31 * 24 * 60 * 60 * 1000,
      expiresAt: Date.now() - 1000,
    };
    await AsyncStorage.setItem(key, JSON.stringify(expired));

    const cached = await getCachedOSRMRoute(key, true);
    expect(cached).not.toBeNull();
    expect(cached!.totalDistance).toBe(staleRoute.totalDistance);
  });
});
