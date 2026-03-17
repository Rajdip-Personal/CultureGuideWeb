/**
 * API Configuration Constants
 *
 * Restaurant Discovery Feature Configuration
 */

export const API_CONFIG = {
  // Google Places API Key - NOW SECURED IN BACKEND
  // This is kept for backward compatibility with mock data on web platform
  GOOGLE_PLACES_API_KEY: process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY || 'backend-secured',

  // Search parameters
  SEARCH_RADIUS_METERS: 5000, // 5km radius from user location
  MIN_RATING: 4.2, // Minimum restaurant rating
  MIN_REVIEW_COUNT: 100, // Minimum number of reviews for quality

  // Cache settings
  CACHE_TTL_HOURS: 24, // Restaurant cache Time-To-Live
  LOCATION_CACHE_MINUTES: 5, // Location cache freshness
  LOCATION_STALENESS_METERS: 500, // Re-fetch if user moves >500m

  // API rate limiting
  PLACE_DETAILS_DELAY_MS: 100, // Delay between Place Details API calls
  MAX_RESTAURANTS_PER_SEARCH: 20, // Limit results to stay within free tier
};

export const RESTAURANT_TYPES = [
  'restaurant',
  'cafe',
  'bakery',
  'food',
  'meal_takeaway',
  'meal_delivery',
  'bar',
] as const;
