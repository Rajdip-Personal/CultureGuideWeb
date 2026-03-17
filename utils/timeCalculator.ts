import { ItineraryAttraction } from '../types';
import { calculateDistance } from './routePathGenerator';

/**
 * Constants for time calculation
 */
const WALKING_SPEED_KM_PER_HOUR = 5; // 5 km/h walking speed
const MINUTES_PER_KM_WALKING = 12; // 60 min / 5 km/h = 12 min/km
const WALKING_TIME_THRESHOLD_MINUTES = 15; // If >15 min walk, assume transit
const TRANSIT_TIME_BASE_MINUTES = 20; // Base transit time (wait + ride)
const TRANSIT_TIME_PER_KM = 5; // Additional time per km for transit

/**
 * Convert time string (HH:MM) to minutes since midnight
 */
function timeToMinutes(timeStr: string): number {
  const match = timeStr.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) {
    throw new Error(`Invalid time format: ${timeStr}. Expected HH:MM`);
  }

  const hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);

  if (hours < 0 || hours > 23) {
    throw new Error(`Invalid hours: ${hours}. Must be 0-23`);
  }
  if (minutes < 0 || minutes > 59) {
    throw new Error(`Invalid minutes: ${minutes}. Must be 0-59`);
  }

  return hours * 60 + minutes;
}

/**
 * Convert minutes since midnight to time string (HH:MM AM/PM)
 */
function minutesToTime(totalMinutes: number): string {
  // Handle times past midnight (e.g., 25:00 -> 01:00 next day)
  const mins = totalMinutes % (24 * 60);

  const hours = Math.floor(mins / 60);
  const minutes = mins % 60;

  // Convert to 12-hour format with AM/PM
  const period = hours < 12 ? 'AM' : 'PM';
  const displayHours = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;

  return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`;
}

/**
 * Calculate transit time between two points
 *
 * Logic:
 * - If walking time <= 15 min (distance <= 1.25 km): walking time
 * - If walking time > 15 min: use transit (20 min base + 5 min/km)
 */
function calculateTransitTime(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number }
): {
  travelMinutes: number;
  travelMode: 'walking' | 'transit';
  distanceMeters: number;
} {
  const distanceMeters = calculateDistance(from, to);
  const distanceKm = distanceMeters / 1000;
  const walkingMinutes = distanceKm * MINUTES_PER_KM_WALKING;

  if (walkingMinutes <= WALKING_TIME_THRESHOLD_MINUTES) {
    return {
      travelMinutes: Math.ceil(walkingMinutes),
      travelMode: 'walking',
      distanceMeters,
    };
  } else {
    // Transit time: base time + distance-based time
    const transitMinutes = TRANSIT_TIME_BASE_MINUTES + (distanceKm * TRANSIT_TIME_PER_KM);
    return {
      travelMinutes: Math.ceil(transitMinutes),
      travelMode: 'transit',
      distanceMeters,
    };
  }
}

/**
 * Calculate sequential times for all attractions
 *
 * @param attractions - Array of attractions with coordinates and durations
 * @param startTime - Start time in HH:MM format (e.g., "09:00")
 * @returns Updated attractions with calculated times
 */
export function calculateSequentialTimes(
  attractions: ItineraryAttraction[],
  startTime: string
): ItineraryAttraction[] {
  console.log('[TimeCalculator] Starting calculation');
  console.log('[TimeCalculator] Start time:', startTime);
  console.log('[TimeCalculator] Attractions count:', attractions.length);

  // Validate start time
  let currentMinutes: number;
  try {
    currentMinutes = timeToMinutes(startTime);
  } catch (error) {
    console.error('[TimeCalculator] Invalid start time:', error);
    throw error;
  }

  const updated: ItineraryAttraction[] = [];

  for (let i = 0; i < attractions.length; i++) {
    const attraction = attractions[i];

    console.log(`[TimeCalculator] Processing ${i + 1}/${attractions.length}: ${attraction.name}`);

    // Set arrival time for this attraction
    const arrivalTime = minutesToTime(currentMinutes);
    console.log(`[TimeCalculator]   Arrival: ${arrivalTime}`);

    // Add attraction with calculated time
    updated.push({
      ...attraction,
      estimatedTime: arrivalTime,
    });

    // Add duration of this attraction to cumulative time
    currentMinutes += attraction.estimatedDuration;
    console.log(`[TimeCalculator]   Duration: ${attraction.estimatedDuration} min`);
    console.log(`[TimeCalculator]   Departure: ${minutesToTime(currentMinutes)}`);

    // If not the last attraction, calculate travel time to next
    if (i < attractions.length - 1) {
      const nextAttraction = attractions[i + 1];

      // Check if both have coordinates
      if (attraction.coordinates && nextAttraction.coordinates) {
        const transit = calculateTransitTime(
          attraction.coordinates,
          nextAttraction.coordinates
        );

        console.log(`[TimeCalculator]   Travel to next: ${transit.travelMinutes} min (${transit.travelMode})`);
        console.log(`[TimeCalculator]   Distance: ${Math.round(transit.distanceMeters)}m`);

        // Add travel time to cumulative time
        currentMinutes += transit.travelMinutes;
      } else {
        console.warn(`[TimeCalculator]   Missing coordinates, using default 10 min travel time`);
        // Default travel time if coordinates missing
        currentMinutes += 10;
      }
    }
  }

  const endTime = minutesToTime(currentMinutes);
  console.log(`[TimeCalculator] Calculation complete. End time: ${endTime}`);

  return updated;
}

/**
 * Validate time string format
 */
export function validateTimeFormat(timeStr: string): boolean {
  return /^\d{1,2}:\d{2}$/.test(timeStr);
}
