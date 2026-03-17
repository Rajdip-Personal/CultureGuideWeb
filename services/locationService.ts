/**
 * Location Service
 *
 * Handles GPS location, permissions, and distance calculations.
 * Uses expo-location on native, browser Geolocation API on web.
 */

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_CONFIG } from '../config/api';

const LOCATION_CACHE_KEY = '@culture_guide:user_location';

export interface LocationResult {
  coords: {
    latitude: number;
    longitude: number;
  };
  timestamp: number;
  error?: string;
}

/**
 * Request location permission from user
 * Returns true if granted, false if denied
 */
export async function requestLocationPermission(): Promise<boolean> {
  try {
    if (Platform.OS === 'web') {
      if (navigator.permissions) {
        const result = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
        return result.state !== 'denied';
      }
      return true; // Will prompt on getCurrentPosition
    }
    const Location = await import('expo-location');
    const { status } = await Location.requestForegroundPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Location permission request failed:', error);
    return false;
  }
}

/**
 * Get current GPS location
 * Returns null if permission denied or location unavailable
 * Includes 10-second timeout
 */
export async function getCurrentLocation(): Promise<LocationResult | null> {
  try {
    if (Platform.OS === 'web') {
      return await getWebLocation();
    }

    const Location = await import('expo-location');
    const { status } = await Location.getForegroundPermissionsAsync();

    if (status !== 'granted') {
      console.log('Location permission not granted');
      return null;
    }

    // Get current location with timeout
    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
      timeInterval: 10000, // 10 second timeout
    });

    const result: LocationResult = {
      coords: {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      },
      timestamp: Date.now(),
    };

    // Cache the location
    await cacheLocation(result);

    return result;
  } catch (error: any) {
    console.error('Failed to get current location:', error);

    // Try to return cached location as fallback
    const cached = await getCachedLocation();
    if (cached) {
      return {
        ...cached,
        error: 'Using cached location',
      };
    }

    return null;
  }
}

/**
 * Browser Geolocation API helper
 */
function getWebLocation(): Promise<LocationResult | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      console.log('Browser geolocation not available');
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          coords: {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          },
          timestamp: Date.now(),
        });
      },
      (error) => {
        console.error('Web geolocation error:', error.message);
        resolve(null);
      },
      { timeout: 10000, enableHighAccuracy: false }
    );
  });
}

/**
 * Get cached location if available and fresh
 * Returns null if cache is older than LOCATION_CACHE_MINUTES
 */
export async function getCachedLocation(): Promise<LocationResult | null> {
  try {
    const cached = await AsyncStorage.getItem(LOCATION_CACHE_KEY);

    if (!cached) {
      return null;
    }

    const location: LocationResult = JSON.parse(cached);

    // Check if cache is still fresh (5 minutes)
    if (isLocationStale(location.timestamp)) {
      console.log('Cached location is stale');
      return null;
    }

    return location;
  } catch (error) {
    console.error('Failed to get cached location:', error);
    return null;
  }
}

/**
 * Cache location for quick retrieval
 */
export async function cacheLocation(location: LocationResult): Promise<void> {
  try {
    await AsyncStorage.setItem(LOCATION_CACHE_KEY, JSON.stringify(location));
  } catch (error) {
    console.error('Failed to cache location:', error);
  }
}

/**
 * Check if cached location is stale (older than LOCATION_CACHE_MINUTES)
 */
export function isLocationStale(timestamp: number): boolean {
  const now = Date.now();
  const ageMinutes = (now - timestamp) / 1000 / 60;
  return ageMinutes > API_CONFIG.LOCATION_CACHE_MINUTES;
}

/**
 * Calculate distance between two coordinates in meters
 * Uses Haversine formula
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3; // Earth radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  const distance = R * c; // Distance in meters

  return Math.round(distance);
}

/**
 * Check if user has moved significantly from cached location
 * Returns true if moved more than LOCATION_STALENESS_METERS
 */
export function hasUserMoved(
  oldLocation: { latitude: number; longitude: number },
  newLocation: { latitude: number; longitude: number }
): boolean {
  const distance = calculateDistance(
    oldLocation.latitude,
    oldLocation.longitude,
    newLocation.latitude,
    newLocation.longitude
  );

  return distance > API_CONFIG.LOCATION_STALENESS_METERS;
}

/**
 * Format distance for display
 * Returns "0.8 km" or "350 m"
 */
export function formatDistance(meters: number): string {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(1)} km`;
  }
  return `${Math.round(meters)} m`;
}
