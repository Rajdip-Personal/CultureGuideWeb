import { findLandmarkByName as findParisLandmark, Landmark, PARIS_LANDMARKS } from '../data/landmarks/paris';
import { ROME_LANDMARKS } from '../data/landmarks/rome';
import { VENICE_LANDMARKS } from '../data/landmarks/venice';

const ALL_LANDMARKS: Record<string, Landmark[]> = {
  paris: PARIS_LANDMARKS,
  rome: ROME_LANDMARKS,
  venice: VENICE_LANDMARKS,
};

function findLandmarkByNameInCity(name: string, cityId: string): Landmark | null {
  const landmarks = ALL_LANDMARKS[cityId];
  if (!landmarks) return findParisLandmark(name); // fallback to Paris for backward compat
  const normalized = name.toLowerCase().trim();
  for (const landmark of landmarks) {
    if (landmark.name.toLowerCase() === normalized) return landmark;
    if (landmark.aliases.some(a => a.toLowerCase() === normalized)) return landmark;
  }
  return null;
}
import { storageService } from './storageService';
import { BACKEND_URL, API_KEY } from '../config/backend';
// import OpenAI from 'openai'; // Now using backend proxy

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface EnhancedCoordinates extends Coordinates {
  touristMagnitude?: number; // 0-100 score for tourist trap detection
  neighborhood?: string;
  confidence?: 'high' | 'medium' | 'low';
  source?: 'local' | 'cache' | 'ai' | 'google';
}

interface GeocodingCache {
  [key: string]: {
    coordinates: Coordinates;
    touristMagnitude?: number;
    neighborhood?: string;
    confidence?: string;
    source?: string;
    timestamp: number;
  };
}

const CACHE_TTL = 30 * 24 * 60 * 60 * 1000; // 30 days in milliseconds
const GEOCODING_CACHE_KEY = '@culture_guide:geocoding_cache';

/**
 * Four-tier geocoding strategy:
 * 1. Local landmark database (0ms, $0) - covers ~90% of tourist itineraries
 * 2. AsyncStorage cache with 30-day TTL (0ms, $0)
 * 3. AI Geocoding via OpenAI ($0.0002 per request) - fast, cheap, includes metadata
 * 4. Google Geocoding API ($0.005 per request) - fallback if AI uncertain
 */
export async function geocodeAttraction(
  attractionName: string,
  cityId: string
): Promise<Coordinates | null> {
  // Add null/undefined check
  if (!attractionName || !cityId) {
    console.warn('[geocodingService] Missing attractionName or cityId:', { attractionName, cityId });
    return null;
  }

  console.log('[geocodingService] Geocoding attraction:', attractionName, 'in', cityId);

  // Tier 1: Local landmark database (instant, free) - Paris, Rome, Venice
  const landmark = findLandmarkByNameInCity(attractionName, cityId);
  if (landmark) {
    console.log('[geocodingService] ✅ Found in landmarks database:', landmark.name);
    return landmark.coordinates;
  }

  // Tier 2: Cache lookup (instant, free)
  const cacheKey = `${cityId}:${attractionName.toLowerCase().trim()}`;
  const cached = await getCachedCoordinates(cacheKey);
  if (cached) {
    console.log('[geocodingService] Found in cache:', cached);
    return cached;
  }

  // Tier 3: AI Geocoding (fast, 10x cheaper than Google)
  console.log('[geocodingService] Not in database or cache, trying AI geocoding...');
  const aiResult = await geocodeWithAI(attractionName, cityId);

  // DEBUG: Log what AI returned
  if (!aiResult) {
    console.warn('[geocodingService] ⚠️ AI returned null result');
  } else {
    console.log('[geocodingService] 📍 AI returned result with confidence:', aiResult.confidence);
  }

  if (aiResult && aiResult.confidence === 'high') {
    // AI is confident - cache and return
    await cacheEnhancedCoordinates(cacheKey, aiResult);
    console.log('[geocodingService] ✅ Geocoded via AI (high confidence) and cached:', aiResult);
    return aiResult;
  } else if (aiResult && aiResult.confidence === 'medium') {
    // AI is somewhat confident - use but log warning
    await cacheEnhancedCoordinates(cacheKey, aiResult);
    console.log('[geocodingService] ✅ Geocoded via AI (medium confidence):', aiResult);
    return aiResult;
  } else if (aiResult && aiResult.confidence === 'low') {
    console.warn('[geocodingService] ⚠️ AI returned low confidence result, will try Google API fallback');
  }

  // Tier 4: Google Geocoding API (fallback for low confidence or AI failure)
  console.log('[geocodingService] 🔄 AI uncertain or failed, falling back to Google API...');
  const googleResult = await geocodeWithGoogleAPI(attractionName, cityId);

  if (googleResult) {
    // Cache the result for future use
    await cacheCoordinates(cacheKey, googleResult);
    console.log('[geocodingService] Geocoded via Google API and cached:', googleResult);
    return googleResult;
  }

  console.warn('[geocodingService] Could not geocode attraction:', attractionName);
  return null;
}

/**
 * Get coordinates from AsyncStorage cache
 */
async function getCachedCoordinates(cacheKey: string): Promise<Coordinates | null> {
  try {
    const cache = await loadCache();
    const entry = cache[cacheKey];

    if (!entry) {
      return null;
    }

    // Check if cache entry is expired (>30 days old)
    const age = Date.now() - entry.timestamp;
    if (age > CACHE_TTL) {
      console.log('[geocodingService] Cache entry expired:', cacheKey);
      // Remove expired entry
      delete cache[cacheKey];
      await saveCache(cache);
      return null;
    }

    return entry.coordinates;
  } catch (error) {
    console.error('[geocodingService] Error reading cache:', error);
    return null;
  }
}

/**
 * Save coordinates to AsyncStorage cache
 */
async function cacheCoordinates(cacheKey: string, coordinates: Coordinates): Promise<void> {
  try {
    const cache = await loadCache();
    cache[cacheKey] = {
      coordinates,
      timestamp: Date.now()
    };
    await saveCache(cache);
  } catch (error) {
    console.error('[geocodingService] Error writing to cache:', error);
  }
}

/**
 * Load geocoding cache from AsyncStorage
 */
async function loadCache(): Promise<GeocodingCache> {
  try {
    const data = await storageService.getItem(GEOCODING_CACHE_KEY);
    return data ? JSON.parse(data) : {};
  } catch (error) {
    console.error('[geocodingService] Error loading cache:', error);
    return {};
  }
}

/**
 * Save geocoding cache to AsyncStorage
 */
async function saveCache(cache: GeocodingCache): Promise<void> {
  try {
    await storageService.setItem(GEOCODING_CACHE_KEY, JSON.stringify(cache));
  } catch (error) {
    console.error('[geocodingService] Error saving cache:', error);
  }
}

/**
 * Geocode using OpenAI (GPT-4o-mini)
 * 10x cheaper than Google API, provides rich metadata
 * Returns coordinates with confidence and tourist magnitude
 */
async function geocodeWithAI(
  attractionName: string,
  cityId: string
): Promise<EnhancedCoordinates | null> {
  // AI Geocoding temporarily disabled - falls back to Google API
  // TODO: Implement backend endpoint for AI-powered geocoding
  console.log('[geocodingService] AI geocoding disabled, falling back to Google API');
  return null;

  /* Original AI geocoding code - disabled for security
  const apiKey = process.env.EXPO_PUBLIC_OPENAI_API_KEY;

  if (!apiKey) {
    console.warn('[geocodingService] OpenAI API key not configured');
    return null;
  }

  try {
    const openai = new OpenAI({
      apiKey,
      dangerouslyAllowBrowser: true // Enable for web testing - move to backend in production
    });
    const cityName = getCityName(cityId);

    const prompt = `Geocode this attraction: "${attractionName}" in ${cityName}.

Return ONLY a valid JSON object (no markdown, no explanation) with this exact structure:
{
  "name": "Standardized attraction name",
  "coordinates": {
    "latitude": number,
    "longitude": number
  },
  "neighborhood": "District/neighborhood name",
  "touristMagnitude": number (0-100, where 100 = extremely touristy like Eiffel Tower, 0 = unknown/local spot),
  "confidence": "high" | "medium" | "low"
}

Set confidence:
- "high": You are certain of the exact location (famous landmark)
- "medium": You have a good idea but coordinates may be approximate
- "low": You are guessing or the attraction is ambiguous

Examples:
- "Louvre Museum" → high confidence, touristMagnitude: 100
- "Notre Dame Cathedral" → high confidence, touristMagnitude: 95
- "Small local cafe" → low confidence, touristMagnitude: 0

If you cannot identify the attraction, set confidence to "low".`;

    console.log('[geocodingService] Calling OpenAI for:', attractionName);

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are a geographic data expert. Return only valid JSON.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.1, // Low temperature for consistent results
      max_tokens: 300
    });

    const content = response.choices[0].message.content?.trim();

    // DEBUG: Log raw OpenAI response
    console.log('[geocodingService] 🤖 Raw OpenAI response:', content);

    if (!content) {
      console.warn('[geocodingService] ❌ OpenAI returned empty response');
      return null;
    }

    // Parse JSON response
    let data;
    try {
      data = JSON.parse(content);
      console.log('[geocodingService] 📊 Parsed JSON:', JSON.stringify(data, null, 2));
    } catch (error) {
      console.error('[geocodingService] ❌ Failed to parse OpenAI JSON response:', error);
      console.error('[geocodingService] Raw content that failed to parse:', content);
      return null;
    }

    // Validate response structure
    if (!data.coordinates || typeof data.coordinates.latitude !== 'number' || typeof data.coordinates.longitude !== 'number') {
      console.warn('[geocodingService] ❌ Invalid AI response structure:', data);
      return null;
    }

    // DEBUG: Log confidence level
    console.log('[geocodingService] 🎯 Confidence level:', data.confidence || 'not specified (defaulting to medium)');

    const result: EnhancedCoordinates = {
      latitude: data.coordinates.latitude,
      longitude: data.coordinates.longitude,
      touristMagnitude: data.touristMagnitude || 50,
      neighborhood: data.neighborhood || '',
      confidence: data.confidence || 'medium',
      source: 'ai'
    };

    console.log('[geocodingService] ✅ AI geocoding result:', result);
    return result;

  } catch (error) {
    console.error('[geocodingService] AI geocoding error:', error);
    return null;
  }
  */
}

/**
 * Save enhanced coordinates to cache
 */
async function cacheEnhancedCoordinates(
  cacheKey: string,
  coords: EnhancedCoordinates
): Promise<void> {
  try {
    const cache = await loadCache();
    cache[cacheKey] = {
      coordinates: {
        latitude: coords.latitude,
        longitude: coords.longitude
      },
      touristMagnitude: coords.touristMagnitude,
      neighborhood: coords.neighborhood,
      confidence: coords.confidence,
      source: coords.source,
      timestamp: Date.now()
    };
    await saveCache(cache);
  } catch (error) {
    console.error('[geocodingService] Error writing enhanced coords to cache:', error);
  }
}

/**
 * Geocode using Google Geocoding API
 * Returns null if API key not configured or request fails
 */
async function geocodeWithGoogleAPI(
  attractionName: string,
  cityId: string
): Promise<Coordinates | null> {
  // Get city name for better geocoding results
  const cityName = getCityName(cityId);
  const address = `${attractionName}, ${cityName}`;

  try {
    console.log('[geocodingService] Calling backend API for:', attractionName);

    // Call backend API proxy
    const response = await fetch(`${BACKEND_URL}/api/geocoding/lookup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': API_KEY,
      },
      body: JSON.stringify({ address }),
    });

    if (!response.ok) {
      console.warn('[geocodingService] Backend API error:', response.statusText);
      return null;
    }

    const data = await response.json();

    if (data.status === 'OK' && data.results.length > 0) {
      const location = data.results[0].geometry.location;
      return {
        latitude: location.lat,
        longitude: location.lng
      };
    } else {
      console.warn('[geocodingService] Google API returned no results:', data.status);
      return null;
    }
  } catch (error) {
    console.error('[geocodingService] Backend API error:', error);
    return null;
  }
}

/**
 * Get city name from cityId for geocoding queries
 */
function getCityName(cityId: string): string {
  const cityMap: Record<string, string> = {
    paris: 'Paris, France',
    rome: 'Rome, Italy',
    venice: 'Venice, Italy',
    london: 'London, UK',
    barcelona: 'Barcelona, Spain',
    florence: 'Florence, Italy',
    amsterdam: 'Amsterdam, Netherlands',
    berlin: 'Berlin, Germany',
    prague: 'Prague, Czech Republic',
    vienna: 'Vienna, Austria'
    // Add more cities as needed
  };

  return cityMap[cityId] || cityId;
}

/**
 * Batch geocode multiple attractions
 * Useful for geocoding entire itinerary at once
 */
export async function geocodeAttractions(
  attractionNames: string[],
  cityId: string
): Promise<Map<string, Coordinates | null>> {
  const results = new Map<string, Coordinates | null>();

  for (const name of attractionNames) {
    const coords = await geocodeAttraction(name, cityId);
    results.set(name, coords);

    // Rate limiting: wait 100ms between API calls to avoid hitting limits
    if (coords && !findLandmarkByName(name, cityId)) {
      // If we used API (not database), add delay
      await delay(100);
    }
  }

  return results;
}

/**
 * Clear expired cache entries
 * Can be called periodically to keep cache size manageable
 */
export async function clearExpiredCache(): Promise<void> {
  try {
    const cache = await loadCache();
    let removedCount = 0;

    for (const [key, entry] of Object.entries(cache)) {
      const age = Date.now() - entry.timestamp;
      if (age > CACHE_TTL) {
        delete cache[key];
        removedCount++;
      }
    }

    if (removedCount > 0) {
      await saveCache(cache);
      console.log(`[geocodingService] Cleared ${removedCount} expired cache entries`);
    }
  } catch (error) {
    console.error('[geocodingService] Error clearing cache:', error);
  }
}

/**
 * Clear a specific geocoding cache entry by city and attraction name.
 * Use when a cached geocode is wrong (e.g., wrong hotel location).
 */
export async function clearCacheEntry(cityId: string, attractionName: string): Promise<boolean> {
  try {
    const cache = await loadCache();
    const cacheKey = `${cityId}:${attractionName.toLowerCase().trim()}`;
    if (cache[cacheKey]) {
      console.log(`[geocodingService] Clearing cache entry: ${cacheKey} (was ${JSON.stringify(cache[cacheKey].coordinates)})`);
      delete cache[cacheKey];
      await saveCache(cache);
      return true;
    }
    console.log(`[geocodingService] No cache entry found for: ${cacheKey}`);
    return false;
  } catch (error) {
    console.error('[geocodingService] Error clearing cache entry:', error);
    return false;
  }
}

/**
 * Clear ALL geocoding cache entries. Use for full reset.
 */
export async function clearAllGeocodingCache(): Promise<number> {
  try {
    const cache = await loadCache();
    const count = Object.keys(cache).length;
    await saveCache({});
    console.log(`[geocodingService] Cleared all ${count} geocoding cache entries`);
    return count;
  } catch (error) {
    console.error('[geocodingService] Error clearing all cache:', error);
    return 0;
  }
}

/**
 * Get cache statistics for debugging/monitoring
 */
export async function getCacheStats(): Promise<{
  totalEntries: number;
  expiredEntries: number;
  validEntries: number;
}> {
  try {
    const cache = await loadCache();
    const entries = Object.values(cache);

    const expiredCount = entries.filter(entry => {
      const age = Date.now() - entry.timestamp;
      return age > CACHE_TTL;
    }).length;

    return {
      totalEntries: entries.length,
      expiredEntries: expiredCount,
      validEntries: entries.length - expiredCount
    };
  } catch (error) {
    console.error('[geocodingService] Error getting cache stats:', error);
    return { totalEntries: 0, expiredEntries: 0, validEntries: 0 };
  }
}

// Utility function for delays
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
