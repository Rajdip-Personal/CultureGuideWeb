import { storageService } from '../services/storageService';
import { ItineraryAttraction, RoutingProfile } from '../types';
import { getTotalStraightLineDistance, fetchOSRMRoute } from './routePathGenerator';

const PROFILE_CACHE_KEY_PREFIX = '@culture_guide:routing_profile:';
const DETOUR_RATIO_COMPLEX = 1.8;  // Venice canals, steep hills
const DETOUR_RATIO_MODERATE = 1.4; // Medieval streets, winding paths

// Known city profiles — curated cities get stable profiles regardless of itinerary shape
const CITY_PROFILE_OVERRIDES: Record<string, RoutingProfile> = {
  paris: { corridorMeters: 400, engine: 'osrm', detourRatio: 1.0, cityWalkMultiplier: 1.0, reason: 'Paris: flat grid city (override)' },
  rome: { corridorMeters: 250, engine: 'osrm', detourRatio: 1.5, cityWalkMultiplier: 1.2, reason: 'Rome: moderate hills (override)' },
  venice: { corridorMeters: 150, engine: 'graphhopper', detourRatio: 2.0, cityWalkMultiplier: 1.5, reason: 'Venice: canals (override)' },
};

/**
 * Detect optimal routing profile for a city based on route geometry
 * Auto-detects corridor width from detour ratio (walking distance / straight-line distance)
 *
 * - detourRatio > 1.8 = 150m corridor (complex terrain like Venice canals)
 * - detourRatio > 1.4 = 250m corridor (moderate complexity like medieval streets)
 * - detourRatio < 1.4 = 400m corridor (open grid cities)
 *
 * Results are cached per city to avoid recalculation.
 */
export async function detectRoutingProfile(
  cityId: string,
  attractions: ItineraryAttraction[]
): Promise<RoutingProfile> {
  console.log('[RoutingProfile] Detecting profile for', cityId);

  // Check city-specific overrides first (curated cities have known profiles)
  const override = CITY_PROFILE_OVERRIDES[cityId.toLowerCase()];
  if (override) {
    console.log(`[RoutingProfile] Using city override: ${override.reason}`);
    await cacheProfile(cityId, override);
    return override;
  }

  // Check cache first
  const cached = await getCachedProfile(cityId);
  if (cached) {
    console.log('[RoutingProfile] Using cached profile:', cached.reason);
    return cached;
  }

  // Calculate detour ratio
  try {
    // Filter valid attractions with coordinates
    const validAttractions = attractions.filter(a => a.coordinates && !a.isPlaceholder);

    if (validAttractions.length < 2) {
      console.log('[RoutingProfile] < 2 attractions, using default profile');
      return getSafeDefaultProfile();
    }

    const osrmRoute = await fetchOSRMRoute(validAttractions);
    const straightLine = getTotalStraightLineDistance(validAttractions);

    if (!osrmRoute || straightLine === 0) {
      console.log('[RoutingProfile] OSRM unavailable or zero distance, using default profile');
      return getSafeDefaultProfile();
    }

    const detourRatio = osrmRoute.totalDistance / straightLine;
    console.log(`[RoutingProfile] Detour ratio: ${detourRatio.toFixed(2)} (${osrmRoute.totalDistance}m / ${straightLine}m)`);

    let corridorMeters: number;
    let engine: 'osrm' | 'graphhopper';
    let reason: string;
    let cityWalkMultiplier: number;

    if (detourRatio > DETOUR_RATIO_COMPLEX) {
      // Very complex terrain (Venice canals, steep hills, forced detours)
      corridorMeters = 150;
      engine = 'graphhopper';  // May need better routing for complex terrain
      cityWalkMultiplier = 1.5;  // IMPROVEMENT 3: Venice-like cities (1.5x walk time)
      reason = `Complex terrain (detour ratio ${detourRatio.toFixed(2)}): tight corridor, 1.5x walk multiplier`;
    } else if (detourRatio > DETOUR_RATIO_MODERATE) {
      // Moderate complexity (medieval streets, winding paths)
      corridorMeters = 250;
      engine = 'osrm';
      cityWalkMultiplier = 1.2;  // IMPROVEMENT 3: Rome/hilly cities (1.2x walk time)
      reason = `Moderate complexity (detour ratio ${detourRatio.toFixed(2)}): medium corridor, 1.2x walk multiplier`;
    } else {
      // Open grid city (straight streets, grid pattern)
      corridorMeters = 400;
      engine = 'osrm';
      cityWalkMultiplier = 1.0;  // IMPROVEMENT 3: Paris/flat grid (no adjustment)
      reason = `Grid-like city (detour ratio ${detourRatio.toFixed(2)}): wide corridor, 1.0x walk multiplier`;
    }

    const profile: RoutingProfile = {
      corridorMeters,
      engine,
      detourRatio,
      cityWalkMultiplier,  // IMPROVEMENT 3: Add walk time multiplier
      reason
    };

    console.log(`[RoutingProfile] cityWalkMultiplier=${cityWalkMultiplier}`);


    // Cache profile
    await cacheProfile(cityId, profile);
    console.log(`[RoutingProfile] Detected: corridorMeters=${corridorMeters}m, reason="${reason}"`);

    return profile;

  } catch (error: any) {
    console.warn('[RoutingProfile] Detection failed:', error.message || 'Unknown error');
    return getSafeDefaultProfile();
  }
}

/**
 * Get safe default profile when detection fails
 */
function getSafeDefaultProfile(): RoutingProfile {
  return {
    corridorMeters: 400,
    engine: 'osrm',
    detourRatio: 1.0,
    cityWalkMultiplier: 1.0,  // Default: no walk time adjustment
    reason: 'Default profile (detection unavailable)'
  };
}

/**
 * Get cached routing profile for a city
 */
async function getCachedProfile(cityId: string): Promise<RoutingProfile | null> {
  try {
    const key = `${PROFILE_CACHE_KEY_PREFIX}${cityId}`;
    const cached = await storageService.getItem(key);
    if (!cached) return null;

    const profile: RoutingProfile = JSON.parse(cached);

    // Validate profile structure
    if (profile.corridorMeters && profile.engine && profile.reason) {
      return profile;
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Cache routing profile for a city
 */
async function cacheProfile(cityId: string, profile: RoutingProfile): Promise<void> {
  try {
    const key = `${PROFILE_CACHE_KEY_PREFIX}${cityId}`;
    await storageService.setItem(key, JSON.stringify(profile));
    console.log('[RoutingProfile] Cached profile for', cityId);
  } catch (error: any) {
    console.warn('[RoutingProfile] Failed to cache profile:', error.message || 'Unknown error');
  }
}

/**
 * Clear cached routing profile for a city
 * Useful for testing/debugging
 */
export async function clearRoutingProfileCache(cityId: string): Promise<void> {
  const key = `${PROFILE_CACHE_KEY_PREFIX}${cityId}`;
  await storageService.removeItem(key);
  console.log('[RoutingProfile] Cleared cache for', cityId);
}
