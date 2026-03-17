/**
 * Backend API Configuration
 *
 * This file provides the backend API URL for secure API key management.
 * All API calls that require keys should go through the backend proxy.
 */

// Backend URL - on web, derive from current hostname; on native, use LAN IP
function getDefaultBackendUrl(): string {
  if (typeof window !== 'undefined' && window.location) {
    return `http://${window.location.hostname}:3000`;
  }
  return 'http://192.168.68.51:3000';
}

export const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL || getDefaultBackendUrl();

// Backend API Key for authentication
export const API_KEY = process.env.EXPO_PUBLIC_API_KEY || '';

// API endpoints
export const API_ENDPOINTS = {
  ai: {
    analyzeReview: `${BACKEND_URL}/api/ai/analyze-review`,
    parseItinerary: `${BACKEND_URL}/api/ai/parse-itinerary`,
  },
  places: {
    search: `${BACKEND_URL}/api/places/search`,
    details: (placeId: string) => `${BACKEND_URL}/api/places/details/${placeId}`,
    photo: (photoReference: string) => `${BACKEND_URL}/api/places/photo/${photoReference}`,
  },
  geocoding: {
    lookup: `${BACKEND_URL}/api/geocoding/lookup`,
  },
};
