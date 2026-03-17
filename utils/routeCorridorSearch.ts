import { RoutePath, Restaurant, BoundingBox } from '../types';
import { calculateDistance } from './routePathGenerator';
import { errorLogger } from '../services/errorLogger';

/**
 * Calculate bounding box around route with buffer
 * Uses haversine-based meter-to-degree conversion
 */
export function getRouteBoundingBox(
  route: RoutePath,
  bufferMeters: number = 400
): BoundingBox {
  if (route.points.length === 0) {
    throw new Error('Cannot create bounding box for empty route');
  }

  // Find min/max lat/lon
  let north = -90, south = 90, east = -180, west = 180;

  for (const point of route.points) {
    const { latitude, longitude } = point.coordinates;
    if (latitude > north) north = latitude;
    if (latitude < south) south = latitude;
    if (longitude > east) east = longitude;
    if (longitude < west) west = longitude;
  }

  // Calculate center for accurate longitude conversion
  const centerLat = (north + south) / 2;

  // Convert buffer meters to degrees
  const latBuffer = bufferMeters / 111320;  // ~111.32km per degree latitude (fixed)
  const lonBuffer = bufferMeters / (111320 * Math.cos(centerLat * Math.PI / 180));  // Varies by latitude

  const bbox = {
    north: north + latBuffer,
    south: south - latBuffer,
    east: east + lonBuffer,
    west: west - lonBuffer
  };

  console.log(`[routeCorridorSearch] Bounding box: N=${bbox.north.toFixed(4)} S=${bbox.south.toFixed(4)} E=${bbox.east.toFixed(4)} W=${bbox.west.toFixed(4)} (buffer: ${bufferMeters}m)`);

  return bbox;
}

/**
 * Filter restaurants by perpendicular distance to route
 * Only keeps restaurants within maxMeters of actual route path
 */
export function filterByRouteProximity(
  restaurants: Restaurant[],
  route: RoutePath,
  maxMeters: number = 350
): Restaurant[] {
  console.log(`[routeCorridorSearch] Filtering ${restaurants.length} restaurants by corridor proximity (maxMeters: ${maxMeters})`);

  if (route.points.length < 2) {
    console.warn('[routeCorridorSearch] Route has < 2 points, returning all restaurants unfiltered');
    errorLogger.captureError(
      new Error('Corridor filter bypassed: route has < 2 points'),
      { pointCount: route.points.length, restaurantCount: restaurants.length, routeSource: route.routeSource },
      'warning'
    );
    return restaurants;
  }

  const filtered = restaurants.filter(restaurant => {
    const minDist = getMinimumDistanceToRoute(restaurant.coordinates, route);
    return minDist <= maxMeters;
  });

  console.log(`[routeCorridorSearch] ${filtered.length} restaurants within corridor, ${restaurants.length - filtered.length} filtered out`);

  return filtered;
}

/**
 * Calculate minimum perpendicular distance from point to route
 * Checks distance to each route segment
 */
function getMinimumDistanceToRoute(
  point: { latitude: number; longitude: number },
  route: RoutePath
): number {
  let minDistance = Infinity;

  // Check distance to each segment
  for (let i = 0; i < route.points.length - 1; i++) {
    const segmentStart = route.points[i].coordinates;
    const segmentEnd = route.points[i + 1].coordinates;

    const distance = perpendicularDistance(point, segmentStart, segmentEnd);
    if (distance < minDistance) {
      minDistance = distance;
    }
  }

  return minDistance;
}

/**
 * Calculate perpendicular distance from point to line segment
 * If perpendicular projection falls outside segment, returns distance to nearest endpoint
 */
function perpendicularDistance(
  point: { latitude: number; longitude: number },
  segmentStart: { latitude: number; longitude: number },
  segmentEnd: { latitude: number; longitude: number }
): number {
  // Vector from start to end
  const dx = segmentEnd.longitude - segmentStart.longitude;
  const dy = segmentEnd.latitude - segmentStart.latitude;

  if (dx === 0 && dy === 0) {
    // Segment is a point
    return calculateDistance(point, segmentStart);
  }

  // Calculate projection parameter t
  // t = 0 means point projects onto segment start
  // t = 1 means point projects onto segment end
  const t = Math.max(0, Math.min(1,
    ((point.longitude - segmentStart.longitude) * dx + (point.latitude - segmentStart.latitude) * dy) /
    (dx * dx + dy * dy)
  ));

  // Calculate projection point
  const projection = {
    latitude: segmentStart.latitude + t * dy,
    longitude: segmentStart.longitude + t * dx
  };

  // Return distance to projection
  return calculateDistance(point, projection);
}
