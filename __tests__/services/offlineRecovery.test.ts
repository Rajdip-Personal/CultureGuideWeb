/**
 * Offline Recovery Tests — Stale Cache Fallback
 *
 * Tests for findAnyCacheForMeal() in storageService and stale cache
 * recovery in hybridRecommendationEngine's Tier 3 catch block.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { storageService } from '../../services/storageService';
import { SCORING_VERSION } from '../../utils/recommendationRanker';

// Helper to create a cache entry as stored in AsyncStorage
function makeCacheEntry(options: {
  cityId: string;
  mealType: string;
  routeHash?: string;
  version?: number;
  generatedAt?: number;
  expiresAt?: number;
  recommendations?: Array<{ id: string; name: string }>;
  cost?: number;
}) {
  const {
    cityId,
    mealType,
    routeHash = 'abc123',
    version = SCORING_VERSION,
    generatedAt = Date.now() - 3600000, // 1 hour ago
    expiresAt = Date.now() - 1000, // expired 1 second ago (stale)
    recommendations = [{ id: `${cityId}-r1`, name: 'Test Restaurant' }],
    cost = 0.16,
  } = options;

  const key = `@culture_guide:ai_cache:${cityId}:${routeHash}:${mealType}:v${version}`;
  const value = JSON.stringify({
    cityId,
    routeHash,
    mealType,
    recommendations,
    generatedAt,
    expiresAt,
    cost,
  });

  return { key, value };
}

describe('findAnyCacheForMeal — stale cache recovery', () => {
  beforeEach(() => {
    AsyncStorage.clear();
  });

  it('returns stale cache when Tier 3 fails and cache exists', async () => {
    // Set up an expired cache entry for paris:breakfast
    const { key, value } = makeCacheEntry({
      cityId: 'paris',
      mealType: 'breakfast',
    });
    await AsyncStorage.setItem(key, value);

    const result = await storageService.findAnyCacheForMeal('paris', 'breakfast');

    expect(result).not.toBeNull();
    expect(result!.recommendations).toHaveLength(1);
    expect(result!.recommendations[0].id).toBe('paris-r1');
    expect(result!.isStale).toBe(true);
  });

  it('returns empty with null when no cache exists', async () => {
    const result = await storageService.findAnyCacheForMeal('paris', 'breakfast');

    expect(result).toBeNull();
  });

  it('prefers most recent stale cache when multiple exist', async () => {
    // Older cache (2 days ago)
    const older = makeCacheEntry({
      cityId: 'paris',
      mealType: 'lunch',
      routeHash: 'route-old',
      generatedAt: Date.now() - 172800000, // 2 days ago
      expiresAt: Date.now() - 86400000, // expired 1 day ago
      recommendations: [{ id: 'paris-old', name: 'Old Restaurant' }],
    });

    // Newer cache (3 hours ago)
    const newer = makeCacheEntry({
      cityId: 'paris',
      mealType: 'lunch',
      routeHash: 'route-new',
      generatedAt: Date.now() - 10800000, // 3 hours ago
      expiresAt: Date.now() - 1000, // expired just now
      recommendations: [{ id: 'paris-new', name: 'New Restaurant' }],
    });

    await AsyncStorage.setItem(older.key, older.value);
    await AsyncStorage.setItem(newer.key, newer.value);

    const result = await storageService.findAnyCacheForMeal('paris', 'lunch');

    expect(result).not.toBeNull();
    expect(result!.recommendations[0].id).toBe('paris-new');
    expect(result!.isStale).toBe(true);
  });

  it('stale cache from old SCORING_VERSION is still returned', async () => {
    const oldVersion = SCORING_VERSION - 1;
    const { key, value } = makeCacheEntry({
      cityId: 'rome',
      mealType: 'dinner',
      version: oldVersion,
      generatedAt: Date.now() - 86400000, // 1 day ago
      expiresAt: Date.now() - 3600000, // expired 1 hour ago
      recommendations: [{ id: 'rome-v4', name: 'Old Version Restaurant' }],
    });

    await AsyncStorage.setItem(key, value);

    const result = await storageService.findAnyCacheForMeal('rome', 'dinner');

    expect(result).not.toBeNull();
    expect(result!.recommendations[0].id).toBe('rome-v4');
    expect(result!.isStale).toBe(true);
  });

  it('staleCacheWarning includes cache age in hours', async () => {
    const sixHoursAgo = Date.now() - 6 * 3600000;
    const { key, value } = makeCacheEntry({
      cityId: 'venice',
      mealType: 'lunch',
      generatedAt: sixHoursAgo,
      expiresAt: Date.now() - 1000,
    });

    await AsyncStorage.setItem(key, value);

    const result = await storageService.findAnyCacheForMeal('venice', 'lunch');

    expect(result).not.toBeNull();
    expect(result!.staleCacheWarning).toMatch(/6/); // Should mention ~6 hours
    expect(result!.staleCacheWarning).toMatch(/hour/i);
  });

  it('returns fresh (non-expired) cache if available alongside stale ones', async () => {
    // Stale cache
    const stale = makeCacheEntry({
      cityId: 'paris',
      mealType: 'breakfast',
      routeHash: 'route-stale',
      expiresAt: Date.now() - 1000,
      recommendations: [{ id: 'paris-stale', name: 'Stale' }],
    });

    // Fresh cache (not expired)
    const fresh = makeCacheEntry({
      cityId: 'paris',
      mealType: 'breakfast',
      routeHash: 'route-fresh',
      expiresAt: Date.now() + 86400000, // expires tomorrow
      recommendations: [{ id: 'paris-fresh', name: 'Fresh' }],
    });

    await AsyncStorage.setItem(stale.key, stale.value);
    await AsyncStorage.setItem(fresh.key, fresh.value);

    const result = await storageService.findAnyCacheForMeal('paris', 'breakfast');

    expect(result).not.toBeNull();
    expect(result!.recommendations[0].id).toBe('paris-fresh');
    expect(result!.isStale).toBe(false);
  });

  it('ignores cache entries for different meal types', async () => {
    const { key, value } = makeCacheEntry({
      cityId: 'paris',
      mealType: 'dinner', // dinner, not breakfast
    });

    await AsyncStorage.setItem(key, value);

    const result = await storageService.findAnyCacheForMeal('paris', 'breakfast');

    expect(result).toBeNull();
  });

  it('ignores cache entries for different cities', async () => {
    const { key, value } = makeCacheEntry({
      cityId: 'rome',
      mealType: 'lunch',
    });

    await AsyncStorage.setItem(key, value);

    const result = await storageService.findAnyCacheForMeal('paris', 'lunch');

    expect(result).toBeNull();
  });
});
