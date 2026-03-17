/**
 * Cache Warmer Tests — Pre-trip Cache Warming & Pinned Cache
 *
 * Tests for:
 * - warmCityCache() in services/cacheWarmer.ts
 * - setPinnedCache() and isPinned() in storageService.ts
 * - clearExpiredCache() skipping pinned entries
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { storageService } from '../../services/storageService';
import { SCORING_VERSION } from '../../utils/recommendationRanker';

describe('Pinned Cache — storageService', () => {
  beforeEach(() => {
    AsyncStorage.clear();
  });

  it('setPinnedCache stores data with pinned flag', async () => {
    const key = '@culture_guide:ai_cache:paris:route1:breakfast:v' + SCORING_VERSION;
    const data = { recommendations: [{ id: 'paris-1', name: 'Test' }], cost: 0 };

    await storageService.setPinnedCache(key, JSON.stringify(data));

    const raw = await AsyncStorage.getItem(key);
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw!);
    expect(parsed.__pinned).toBe(true);
    expect(parsed.data).toBeDefined();
  });

  it('isPinned returns true for pinned entries', async () => {
    const key = '@culture_guide:ai_cache:paris:route1:lunch:v' + SCORING_VERSION;
    await storageService.setPinnedCache(key, JSON.stringify({ test: true }));

    const pinned = await storageService.isPinned(key);
    expect(pinned).toBe(true);
  });

  it('isPinned returns false for normal entries', async () => {
    const key = '@culture_guide:ai_cache:paris:route1:lunch:v' + SCORING_VERSION;
    await AsyncStorage.setItem(key, JSON.stringify({ recommendations: [] }));

    const pinned = await storageService.isPinned(key);
    expect(pinned).toBe(false);
  });

  it('isPinned returns false for non-existent keys', async () => {
    const pinned = await storageService.isPinned('nonexistent-key');
    expect(pinned).toBe(false);
  });

  it('clearExpiredCache skips pinned entries', async () => {
    // Create an expired AI cache entry that IS pinned
    const pinnedKey = `@culture_guide:ai_cache:paris:route1:breakfast:v${SCORING_VERSION}`;
    const pinnedData = {
      __pinned: true,
      data: JSON.stringify({
        recommendations: [{ id: 'paris-1' }],
        generatedAt: Date.now() - 86400000,
        expiresAt: Date.now() - 1000, // expired
        cost: 0,
      }),
    };
    await AsyncStorage.setItem(pinnedKey, JSON.stringify(pinnedData));

    // Create an expired AI cache entry that is NOT pinned
    const unpinnedKey = `@culture_guide:ai_cache:paris:route2:lunch:v${SCORING_VERSION}`;
    const unpinnedData = {
      recommendations: [{ id: 'paris-2' }],
      generatedAt: Date.now() - 86400000,
      expiresAt: Date.now() - 1000, // expired
      cost: 0,
    };
    await AsyncStorage.setItem(unpinnedKey, JSON.stringify(unpinnedData));

    const result = await storageService.clearExpiredCache();

    // Pinned entry should still exist
    const pinnedStillExists = await AsyncStorage.getItem(pinnedKey);
    expect(pinnedStillExists).not.toBeNull();

    // Unpinned expired entry should be deleted
    const unpinnedStillExists = await AsyncStorage.getItem(unpinnedKey);
    expect(unpinnedStillExists).toBeNull();

    // Should report 1 deleted
    expect(result.deletedCount).toBe(1);
  });

  it('clearExpiredCache still deletes old version entries that are not pinned', async () => {
    const oldVersionKey = `@culture_guide:ai_cache:rome:route1:dinner:v${SCORING_VERSION - 1}`;
    await AsyncStorage.setItem(oldVersionKey, JSON.stringify({
      recommendations: [{ id: 'rome-1' }],
      generatedAt: Date.now(),
      expiresAt: Date.now() + 86400000,
      cost: 0,
    }));

    await storageService.clearExpiredCache();

    const deleted = await AsyncStorage.getItem(oldVersionKey);
    expect(deleted).toBeNull();
  });

  it('clearExpiredCache keeps pinned old version entries', async () => {
    const oldVersionKey = `@culture_guide:ai_cache:rome:route1:dinner:v${SCORING_VERSION - 1}`;
    const pinnedData = {
      __pinned: true,
      data: JSON.stringify({
        recommendations: [{ id: 'rome-1' }],
        generatedAt: Date.now(),
        expiresAt: Date.now() + 86400000,
        cost: 0,
      }),
    };
    await AsyncStorage.setItem(oldVersionKey, JSON.stringify(pinnedData));

    await storageService.clearExpiredCache();

    const kept = await AsyncStorage.getItem(oldVersionKey);
    expect(kept).not.toBeNull();
  });
});
