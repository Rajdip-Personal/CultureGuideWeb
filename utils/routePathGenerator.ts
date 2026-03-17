import { Platform } from 'react-native';
import { ItineraryAttraction, RoutePath, RoutePoint, OSRMRoute } from '../types';
import { errorLogger } from '../services/errorLogger';
import { storageService } from '../services/storageService';

/**
 * Route Path Generator
 *
 * Generates a route path from daily itinerary.
 * Uses OSRM (Open Source Routing Machine) for realistic walking routes when available,
 * with fallback to straight-line interpolation with transit points every 300m.
 * This enables restaurant discovery along the entire route, not just at attractions.
 */

const TRANSIT_POINT_INTERVAL = 300; // meters
const MAX_TRANSIT_POINTS_PER_SEGMENT = 10; // Prevent excessive API calls for very long distances
const OSRM_TIMEOUT_MS = 5000; // 5 second timeout for OSRM API

/**
 * Fetch route from OSRM API
 * Returns realistic walking route with waypoints
 * NOTE: OSRM uses [lon, lat] order (opposite of our app's [lat, lon])
 */
export async function fetchOSRMRoute(
  attractions: ItineraryAttraction[]
): Promise<RoutePath | null> {
  try {
    // Need at least 2 points for a route
    if (attractions.length < 2) {
      return null;
    }

    // Build coordinates: "lon1,lat1;lon2,lat2;..." (NOTE: lon,lat order!)
    const coords = attractions
      .map(a => `${a.coordinates!.longitude},${a.coordinates!.latitude}`)
      .join(';');

    const url = `http://router.project-osrm.org/route/v1/foot/${coords}?overview=full&geometries=geojson`;

    console.log('[routePathGenerator] Calling OSRM for', attractions.length, 'attractions');

    // Fetch with timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), OSRM_TIMEOUT_MS);

    const response = await fetch(url, {
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      const msg = `OSRM HTTP error: ${response.status}`;
      console.log('[routePathGenerator]', msg);
      errorLogger.captureError(new Error(msg), { status: response.status, url }, 'warning');
      return null;
    }

    const data: OSRMRoute = await response.json();

    if (data.code !== 'Ok' || !data.routes?.[0]) {
      const msg = `OSRM returned error: ${data.code}`;
      console.log('[routePathGenerator]', msg);
      errorLogger.captureError(new Error(msg), { code: data.code, url }, 'warning');
      return null;
    }

    const route = data.routes[0];
    console.log('[routePathGenerator] OSRM returned', route.geometry.coordinates.length, 'waypoints');

    // Convert GeoJSON coordinates to RoutePoint[]
    const points: RoutePoint[] = route.geometry.coordinates.map((coord: [number, number], idx: number) => ({
      coordinates: {
        latitude: coord[1],  // GeoJSON is [lon, lat]
        longitude: coord[0]
      },
      attractionId: findNearestAttractionId(coord, attractions),
      type: idx === 0 ? 'start' : (idx === route.geometry.coordinates.length - 1 ? 'end' : 'transit')
    }));

    return {
      points,
      totalDistance: route.distance,  // meters
      estimatedDuration: Math.round(route.duration / 60)  // seconds → minutes
    };
  } catch (error: any) {
    const msg = error.message || 'Unknown error';
    console.log('[routePathGenerator] OSRM failed:', msg);
    errorLogger.captureError(error instanceof Error ? error : new Error(msg), { phase: 'osrm_fetch' }, 'warning');
    return null;
  }
}

/**
 * Find the nearest attraction ID for a coordinate
 * Used by OSRM route conversion to associate waypoints with attractions
 */
function findNearestAttractionId(
  coord: [number, number], // [lon, lat] format from OSRM
  attractions: ItineraryAttraction[]
): string {
  const point = { latitude: coord[1], longitude: coord[0] };

  let nearestId = attractions[0].id;
  let minDistance = Infinity;

  for (const attraction of attractions) {
    if (!attraction.coordinates) continue;

    const distance = calculateDistance(point, attraction.coordinates);
    if (distance < minDistance) {
      minDistance = distance;
      nearestId = attraction.id;
    }
  }

  return nearestId;
}

/**
 * Calculate total straight-line distance for route
 * Used by routing profile detector to calculate detour ratio
 */
export function getTotalStraightLineDistance(
  attractions: ItineraryAttraction[]
): number {
  let total = 0;

  for (let i = 0; i < attractions.length - 1; i++) {
    if (!attractions[i].coordinates || !attractions[i + 1].coordinates) {
      continue;
    }
    total += calculateDistance(attractions[i].coordinates!, attractions[i + 1].coordinates!);
  }

  return total;
}

/**
 * Generate a complete route path from itinerary attractions
 * Uses OSRM for realistic walking routes, falls back to straight-line interpolation
 *
 * @param attractions - List of itinerary attractions
 * @param startLocation - Optional starting location (e.g., current GPS position). If provided, route starts here.
 */
export async function generateRoutePath(
  attractions: ItineraryAttraction[],
  startLocation?: { latitude: number; longitude: number },
  hotelLocation?: { latitude: number; longitude: number }
): Promise<RoutePath> {
  console.log('[routePathGenerator] Generating route path for', attractions.length, 'attractions');
  if (startLocation) {
    console.log('[routePathGenerator] Using custom start location:', startLocation);
  }

  // Filter out attractions without coordinates and placeholders
  const validAttractions = attractions.filter(
    attr => attr.coordinates && !attr.isPlaceholder
  );

  if (validAttractions.length === 0) {
    console.warn('[routePathGenerator] No valid attractions with coordinates');
    return {
      points: [],
      totalDistance: 0,
      estimatedDuration: 0
    };
  }

  // Sort by time (if available)
  let sorted = sortAttractionsByTime(validAttractions);

  // Priority: startLocation (GPS) > hotelLocation > first attraction
  // If hotel provided (and no current GPS), prepend as route start point
  if (hotelLocation && !startLocation) {
    console.log('[routePathGenerator] Using hotel as route start point');
    const hotelAttraction: ItineraryAttraction = {
      id: 'hotel-start',
      name: 'Hotel (Start)',
      estimatedTime: sorted[0]?.estimatedTime || '',
      estimatedDuration: 0,
      isPlaceholder: false,
      coordinates: hotelLocation
    };
    sorted = [hotelAttraction, ...sorted];
  }

  // If startLocation provided (current GPS), create a synthetic "start" attraction
  // This takes priority over hotel location for real-time navigation
  if (startLocation) {
    const startAttraction: ItineraryAttraction = {
      id: 'current-location',
      name: 'Current Location',
      estimatedTime: sorted[0]?.estimatedTime || '',
      estimatedDuration: 0,
      isPlaceholder: false,
      coordinates: startLocation
    };
    sorted = [startAttraction, ...sorted];
  }

  // Try OSRM first for realistic walking routes (with caching)
  if (sorted.length >= 2) {
    const cacheKey = generateOSRMCacheKey('route', sorted);

    // Check cache first
    const cached = await getCachedOSRMRoute(cacheKey);
    if (cached) {
      console.log('[routePathGenerator] Using cached OSRM route');
      return cached;
    }

    const osrmRoute = await fetchOSRMRoute(sorted);
    if (osrmRoute) {
      console.log('[routePathGenerator] Using OSRM route');
      osrmRoute.routeSource = 'osrm';
      // Cache for offline use
      await cacheOSRMRoute(cacheKey, osrmRoute);
      return osrmRoute;
    }

    // OSRM failed — try stale cache as fallback
    const staleRoute = await getCachedOSRMRoute(cacheKey, true);
    if (staleRoute) {
      console.log('[routePathGenerator] Using stale cached OSRM route (offline fallback)');
      return staleRoute;
    }
  }

  // Fall back to existing straight-line logic
  console.log('[routePathGenerator] Falling back to straight-line interpolation');

  // If startLocation provided, create a synthetic "start" attraction
  if (startLocation) {
    const startAttraction: ItineraryAttraction = {
      id: 'current-location',
      name: 'Current Location',
      estimatedTime: sorted[0]?.estimatedTime || '',
      estimatedDuration: 0,
      isPlaceholder: false,
      coordinates: startLocation
    };
    sorted = [startAttraction, ...sorted];
  }

  console.log('[routePathGenerator] Sorted attractions:', sorted.map(a => a.name));

  const points: RoutePoint[] = [];
  let totalDistance = 0;
  let totalDuration = 0;

  // Generate route points
  for (let i = 0; i < sorted.length; i++) {
    const current = sorted[i];

    // Add attraction point
    points.push({
      coordinates: current.coordinates!,
      attractionId: current.id,
      estimatedTime: current.estimatedTime,
      type: i === 0 ? 'start' : (i === sorted.length - 1 ? 'end' : 'attraction')
    });

    // Add duration for this attraction
    totalDuration += current.estimatedDuration;

    // If not the last attraction, add transit points to next attraction
    if (i < sorted.length - 1) {
      const next = sorted[i + 1];
      const segmentDistance = calculateDistance(
        current.coordinates!,
        next.coordinates!
      );

      totalDistance += segmentDistance;

      // Generate transit points along this segment
      const transitPoints = generateTransitPoints(
        current.coordinates!,
        next.coordinates!,
        TRANSIT_POINT_INTERVAL,
        current.id,
        next.id
      );

      points.push(...transitPoints);

      // Estimate walking time (assuming 5 km/h walking speed)
      const walkingMinutes = (segmentDistance / 1000) * 12; // 5 km/h = 12 min/km
      totalDuration += walkingMinutes;
    }
  }

  console.log('[routePathGenerator] Generated', points.length, 'route points');
  console.log('[routePathGenerator] Total distance:', totalDistance.toFixed(0), 'meters');
  console.log('[routePathGenerator] Total duration:', Math.round(totalDuration), 'minutes');

  return {
    points,
    totalDistance,
    estimatedDuration: Math.round(totalDuration),
    routeSource: 'fallback'
  };
}

/**
 * Sort attractions by time
 * Handles various time formats: "9:00 AM", "Morning", etc.
 */
function sortAttractionsByTime(attractions: ItineraryAttraction[]): ItineraryAttraction[] {
  return [...attractions].sort((a, b) => {
    const timeA = parseTime(a.estimatedTime);
    const timeB = parseTime(b.estimatedTime);
    return timeA - timeB;
  });
}

/**
 * Parse time string to minutes since midnight
 * Handles: "9:00 AM", "14:30", "Morning", "Afternoon", "Evening"
 */
function parseTime(timeStr: string): number {
  if (!timeStr) return 0;

  const lower = timeStr.toLowerCase().trim();

  // Handle relative times
  if (lower.includes('morning') || lower.includes('morn')) return 9 * 60; // 9:00 AM
  if (lower.includes('afternoon') || lower.includes('after')) return 14 * 60; // 2:00 PM
  if (lower.includes('evening') || lower.includes('night')) return 18 * 60; // 6:00 PM

  // Handle time formats: "9:00 AM", "14:30", "9am"
  // Try 12-hour format with AM/PM
  const ampm = /(\d{1,2}):?(\d{2})?\s*(am|pm)/i.exec(timeStr);
  if (ampm) {
    let hours = parseInt(ampm[1]);
    const minutes = parseInt(ampm[2] || '0');
    const isPM = ampm[3].toLowerCase() === 'pm';

    if (isPM && hours !== 12) hours += 12;
    if (!isPM && hours === 12) hours = 0;

    return hours * 60 + minutes;
  }

  // Try 24-hour format: "14:30"
  const twentyFour = /(\d{1,2}):(\d{2})/.exec(timeStr);
  if (twentyFour) {
    const hours = parseInt(twentyFour[1]);
    const minutes = parseInt(twentyFour[2]);
    return hours * 60 + minutes;
  }

  // Try simple hour: "9" or "14"
  const simpleHour = /^\d{1,2}$/.exec(timeStr);
  if (simpleHour) {
    return parseInt(timeStr) * 60;
  }

  return 0;
}

/**
 * Generate transit points between two coordinates
 * Creates points every intervalMeters along the straight line
 */
function generateTransitPoints(
  start: { latitude: number; longitude: number },
  end: { latitude: number; longitude: number },
  intervalMeters: number,
  fromAttractionId: string,
  toAttractionId: string
): RoutePoint[] {
  const distance = calculateDistance(start, end);
  const numPoints = Math.min(
    Math.floor(distance / intervalMeters),
    MAX_TRANSIT_POINTS_PER_SEGMENT
  );

  if (numPoints === 0) {
    return [];
  }

  const points: RoutePoint[] = [];

  for (let i = 1; i <= numPoints; i++) {
    // Linear interpolation between start and end
    const fraction = i / (numPoints + 1);

    const lat = start.latitude + (end.latitude - start.latitude) * fraction;
    const lng = start.longitude + (end.longitude - start.longitude) * fraction;

    points.push({
      coordinates: { latitude: lat, longitude: lng },
      attractionId: fromAttractionId, // Associated with the previous attraction
      type: 'transit'
    });
  }

  console.log(
    `[routePathGenerator] Generated ${numPoints} transit points between attractions (${distance.toFixed(0)}m)`
  );

  return points;
}

/**
 * Calculate distance between two coordinates using Haversine formula
 * Returns distance in meters
 */
export function calculateDistance(
  coord1: { latitude: number; longitude: number },
  coord2: { latitude: number; longitude: number }
): number {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (coord1.latitude * Math.PI) / 180;
  const φ2 = (coord2.latitude * Math.PI) / 180;
  const Δφ = ((coord2.latitude - coord1.latitude) * Math.PI) / 180;
  const Δλ = ((coord2.longitude - coord1.longitude) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
}

/**
 * Find the nearest route point to a given coordinate
 * Useful for determining which part of route a restaurant is near
 */
export function findNearestRoutePoint(
  coordinate: { latitude: number; longitude: number },
  routePath: RoutePath
): { point: RoutePoint; distance: number } | null {
  if (routePath.points.length === 0) {
    return null;
  }

  let nearest = routePath.points[0];
  let minDistance = calculateDistance(coordinate, nearest.coordinates);

  for (const point of routePath.points) {
    const distance = calculateDistance(coordinate, point.coordinates);
    if (distance < minDistance) {
      minDistance = distance;
      nearest = point;
    }
  }

  return { point: nearest, distance: minDistance };
}

/**
 * Get estimated time for a route point
 * Useful for meal timing recommendations
 */
export function getEstimatedTimeForPoint(
  point: RoutePoint,
  routePath: RoutePath,
  attractions: ItineraryAttraction[]
): string | undefined {
  // If the point has explicit time, return it
  if (point.estimatedTime) {
    return point.estimatedTime;
  }

  // Find the attraction associated with this point
  const attraction = attractions.find(a => a.id === point.attractionId);
  if (attraction) {
    return attraction.estimatedTime;
  }

  return undefined;
}

/**
 * Determine meal type based on time
 */
export function getMealTypeForTime(time: string): 'breakfast' | 'lunch' | 'dinner' | 'snack' {
  const minutes = parseTime(time);

  if (minutes < 11 * 60) return 'breakfast'; // Before 11 AM
  if (minutes < 15 * 60) return 'lunch'; // 11 AM - 3 PM
  if (minutes < 17 * 60) return 'snack'; // 3 PM - 5 PM
  return 'dinner'; // After 5 PM
}

/**
 * Get route context description for a restaurant location
 * Returns user-friendly description like "After Louvre, toward Notre Dame"
 */
export function getRouteContextDescription(
  restaurantCoord: { latitude: number; longitude: number },
  routePath: RoutePath,
  attractions: ItineraryAttraction[]
): {
  position: 'before' | 'after' | 'between';
  nearbyAttraction: string;
  estimatedTime?: string;
  walkTime: number;
  routeFit: string;
} | null {
  const nearest = findNearestRoutePoint(restaurantCoord, routePath);
  if (!nearest) {
    return null;
  }

  const walkTime = Math.round(nearest.distance / 83); // 5 km/h = 83 m/min

  // Find the attraction associated with this point
  const attraction = attractions.find(a => a.id === nearest.point.attractionId);
  if (!attraction) {
    return null;
  }

  // Determine position (before/after/between)
  const attractionIndex = attractions.findIndex(a => a.id === attraction.id);
  const hasNext = attractionIndex < attractions.length - 1;
  const hasPrevious = attractionIndex > 0;

  let position: 'before' | 'after' | 'between' = 'after';
  let routeFit = '';

  // Get next attraction name for better context
  const nextAttraction = hasNext ? attractions[attractionIndex + 1] : null;

  if (nearest.point.type === 'start') {
    position = 'before';
    routeFit = nextAttraction
      ? `${walkTime} min walk, near ${attraction.name}`
      : `${walkTime} min walk before ${attraction.name}`;
  } else if (nearest.point.type === 'end') {
    position = 'after';
    routeFit = `${walkTime} min walk after ${attraction.name}`;
  } else if (nearest.point.type === 'transit' && nextAttraction) {
    position = 'between';
    routeFit = `${walkTime} min walk toward ${nextAttraction.name}`;
  } else {
    position = 'after';
    routeFit = nextAttraction
      ? `${walkTime} min walk toward ${nextAttraction.name}`
      : `${walkTime} min walk along route`;
  }

  // Format estimated time to include attraction name and time
  const formattedTime = attraction.estimatedTime
    ? `${position === 'before' ? 'Before' : 'After'} ${attraction.name} (${attraction.estimatedTime})`
    : `${position === 'before' ? 'Before' : 'After'} ${attraction.name}`;

  return {
    position,
    nearbyAttraction: attraction.name,
    estimatedTime: formattedTime,
    walkTime,
    routeFit
  };
}

/**
 * Generate route path starting from current device location
 * Falls back gracefully to first attraction if location unavailable
 */
export async function generateRouteFromCurrentLocation(
  attractions: ItineraryAttraction[]
): Promise<{
  routePath: RoutePath;
  startedFromLocation: boolean;
  locationError?: string;
}> {
  try {
    if (Platform.OS === 'web') {
      // Web: use browser geolocation
      const location = await new Promise<{ latitude: number; longitude: number } | null>((resolve) => {
        if (!navigator.geolocation) { resolve(null); return; }
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
          () => resolve(null),
          { timeout: 2000, enableHighAccuracy: false }
        );
      });

      if (location) {
        return {
          routePath: await generateRoutePath(attractions, location),
          startedFromLocation: true
        };
      }

      return {
        routePath: await generateRoutePath(attractions),
        startedFromLocation: false,
        locationError: 'Web geolocation unavailable'
      };
    }

    // Native: Import expo-location dynamically
    const Location = await import('expo-location');

    // Request location permission
    const { status } = await Location.requestForegroundPermissionsAsync();

    if (status !== 'granted') {
      console.log('[routePathGenerator] Location permission denied');
      return {
        routePath: await generateRoutePath(attractions), // Fallback to first attraction
        startedFromLocation: false,
        locationError: 'Permission denied'
      };
    }

    // Get current location with 2-second timeout
    const nativeLocation = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<null>((_, reject) =>
        setTimeout(() => reject(new Error('Timeout')), 2000)
      )
    ]);

    if (!nativeLocation) {
      throw new Error('Location timeout');
    }

    console.log('[routePathGenerator] Using current location:', nativeLocation.coords);

    return {
      routePath: await generateRoutePath(attractions, {
        latitude: nativeLocation.coords.latitude,
        longitude: nativeLocation.coords.longitude
      }),
      startedFromLocation: true
    };

  } catch (error) {
    console.warn('[routePathGenerator] Location fetch failed:', error);

    return {
      routePath: await generateRoutePath(attractions), // Fallback to first attraction
      startedFromLocation: false,
      locationError: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

// ==================== OSRM ROUTE CACHING ====================

const OSRM_CACHE_TTL_DAYS = 30;

/**
 * Generate a deterministic cache key for an OSRM route based on city and attraction coordinates.
 */
export function generateOSRMCacheKey(cityId: string, attractions: ItineraryAttraction[]): string {
  const coordStr = attractions
    .filter(a => a.coordinates)
    .map(a => `${a.coordinates!.latitude.toFixed(5)},${a.coordinates!.longitude.toFixed(5)}`)
    .join(';');

  // Simple hash of the coordinate string
  let hash = 0;
  for (let i = 0; i < coordStr.length; i++) {
    const char = coordStr.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  const hashStr = Math.abs(hash).toString(36);

  return `@culture_guide:osrm_route:${cityId}:${hashStr}`;
}

/**
 * Cache an OSRM route result with a 30-day TTL.
 */
export async function cacheOSRMRoute(key: string, route: RoutePath): Promise<void> {
  const now = Date.now();
  const data = {
    route,
    cachedAt: now,
    expiresAt: now + OSRM_CACHE_TTL_DAYS * 24 * 60 * 60 * 1000,
  };
  await storageService.setItem(key, JSON.stringify(data));
}

/**
 * Get a cached OSRM route if it exists.
 * @param allowStale - If true, return expired cache (for offline fallback)
 */
export async function getCachedOSRMRoute(key: string, allowStale: boolean = false): Promise<RoutePath | null> {
  try {
    const raw = await storageService.getItem(key);
    if (!raw) return null;

    const data = JSON.parse(raw);
    if (!data.route) return null;

    const isExpired = data.expiresAt && data.expiresAt < Date.now();
    if (isExpired && !allowStale) return null;

    return data.route;
  } catch {
    return null;
  }
}
