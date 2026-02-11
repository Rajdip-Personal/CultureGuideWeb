import { ItineraryAttraction, RoutePath, RoutePoint } from '../types';

/**
 * Route Path Generator
 *
 * Generates a route path from daily itinerary with transit points every 300m.
 * This enables restaurant discovery along the entire route, not just at attractions.
 */

const TRANSIT_POINT_INTERVAL = 300; // meters
const MAX_TRANSIT_POINTS_PER_SEGMENT = 10; // Prevent excessive API calls for very long distances

/**
 * Generate a complete route path from itinerary attractions
 * Includes attraction points + transit points every 300m between them
 *
 * @param attractions - List of itinerary attractions
 * @param startLocation - Optional starting location (e.g., current GPS position). If provided, route starts here.
 */
export function generateRoutePath(
  attractions: ItineraryAttraction[],
  startLocation?: { latitude: number; longitude: number }
): RoutePath {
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
    estimatedDuration: Math.round(totalDuration)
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
    // Import expo-location dynamically
    const Location = await import('expo-location');

    // Request location permission
    const { status } = await Location.requestForegroundPermissionsAsync();

    if (status !== 'granted') {
      console.log('[routePathGenerator] Location permission denied');
      return {
        routePath: generateRoutePath(attractions), // Fallback to first attraction
        startedFromLocation: false,
        locationError: 'Permission denied'
      };
    }

    // Get current location with 2-second timeout
    const location = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<null>((_, reject) =>
        setTimeout(() => reject(new Error('Timeout')), 2000)
      )
    ]);

    if (!location) {
      throw new Error('Location timeout');
    }

    console.log('[routePathGenerator] Using current location:', location.coords);

    return {
      routePath: generateRoutePath(attractions, {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude
      }),
      startedFromLocation: true
    };

  } catch (error) {
    console.warn('[routePathGenerator] Location fetch failed:', error);

    return {
      routePath: generateRoutePath(attractions), // Fallback to first attraction
      startedFromLocation: false,
      locationError: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}
