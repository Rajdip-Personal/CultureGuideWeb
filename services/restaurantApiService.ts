/**
 * Restaurant API Service
 *
 * Integrates with Google Places API to fetch restaurant data.
 * Handles: Nearby Search, Place Details, data transformation
 * Uses fetch API for React Native compatibility
 *
 * Web Platform: Uses mock data (CORS limitation)
 * iOS/Android: Uses real Google Places API
 */

import { Platform } from 'react-native';
import { API_CONFIG, RESTAURANT_TYPES } from '../config/api';
import { Restaurant } from '../types';
import { getFamousDishes } from './dishesService';
import { mockRestaurants } from '../data/mockRestaurants';

const PLACES_API_BASE = 'https://maps.googleapis.com/maps/api/place';

export interface RestaurantSearchParams {
  latitude: number;
  longitude: number;
  radius: number;
  cityId: string;
}

/**
 * Search for nearby restaurants using Google Places API
 * Returns filtered and enriched restaurant data
 */
export async function searchNearbyRestaurants(
  params: RestaurantSearchParams
): Promise<Restaurant[]> {
  try {
    // Web platform: Use mock data (CORS limitation with Google Places API)
    if (Platform.OS === 'web') {
      console.log('Web platform detected: Using mock restaurant data');
      await delay(800); // Simulate API delay

      // Filter mock restaurants for the requested city
      const cityRestaurants = mockRestaurants
        .filter(r => r.cityId === params.cityId)
        .map(r => ({
          ...r,
          // Recalculate distance from search location
          distance: calculateMockDistance(
            params.latitude,
            params.longitude,
            r.coordinates.latitude,
            r.coordinates.longitude
          ),
        }))
        .sort((a, b) => (a.distance || 0) - (b.distance || 0));

      console.log(`Mock data: ${cityRestaurants.length} restaurants for ${params.cityId}`);
      return cityRestaurants;
    }

    // iOS/Android: Use real Google Places API
    const apiKey = API_CONFIG.GOOGLE_PLACES_API_KEY;

    if (!apiKey || apiKey === 'your_api_key_here') {
      throw new Error(
        'Google Places API key not configured. Please add EXPO_PUBLIC_GOOGLE_PLACES_API_KEY to .env.local'
      );
    }

    console.log('Searching nearby restaurants:', params);

    // Build Nearby Search URL
    const location = `${params.latitude},${params.longitude}`;
    const url = `${PLACES_API_BASE}/nearbysearch/json?location=${location}&radius=${params.radius}&type=restaurant&key=${apiKey}`;

    // Nearby Search API call using fetch
    const response = await fetch(url);
    const data = await response.json();

    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      throw new Error(`Google Places API error: ${data.status} - ${data.error_message || ''}`);
    }

    const places = data.results || [];
    console.log(`Found ${places.length} places from Nearby Search`);

    // Filter to include only restaurant types
    const restaurantPlaces = places.filter((place: any) =>
      place.types?.some((type: string) => RESTAURANT_TYPES.includes(type as any))
    );

    console.log(`Filtered to ${restaurantPlaces.length} restaurant places`);

    // Limit results to stay within free tier
    const limitedPlaces = restaurantPlaces.slice(
      0,
      API_CONFIG.MAX_RESTAURANTS_PER_SEARCH
    );

    // Fetch details for each restaurant with rate limiting
    const restaurants: Restaurant[] = [];

    for (const place of limitedPlaces) {
      try {
        // Delay to respect rate limits
        await delay(API_CONFIG.PLACE_DETAILS_DELAY_MS);

        const restaurant = await fetchRestaurantDetails(
          place.place_id!,
          params.cityId
        );

        if (restaurant) {
          restaurants.push(restaurant);
        }
      } catch (error) {
        console.error(
          `Failed to fetch details for place ${place.place_id}:`,
          error
        );
        // Continue with next restaurant
      }
    }

    console.log(`Successfully fetched ${restaurants.length} restaurant details`);

    return restaurants;
  } catch (error: any) {
    console.error('Search nearby restaurants failed:', error);
    throw new Error(error.message || 'Failed to search restaurants');
  }
}

/**
 * Fetch detailed information for a specific restaurant
 */
export async function fetchRestaurantDetails(
  placeId: string,
  cityId: string
): Promise<Restaurant | null> {
  try {
    const apiKey = API_CONFIG.GOOGLE_PLACES_API_KEY;

    // Build Place Details URL
    const fields = [
      'place_id',
      'name',
      'formatted_address',
      'geometry',
      'rating',
      'user_ratings_total',
      'price_level',
      'types',
      'opening_hours',
      'photos',
    ].join(',');

    const url = `${PLACES_API_BASE}/details/json?place_id=${placeId}&fields=${fields}&key=${apiKey}`;

    // Place Details API call using fetch
    const response = await fetch(url);
    const data = await response.json();

    if (data.status !== 'OK') {
      console.error(`Place Details API error: ${data.status}`);
      return null;
    }

    const place = data.result;

    // Transform to Restaurant type
    const restaurant = transformGooglePlaceToRestaurant(place, cityId);

    return restaurant;
  } catch (error) {
    console.error('Fetch restaurant details failed:', error);
    return null;
  }
}

/**
 * Transform Google Place data to Restaurant type
 */
function transformGooglePlaceToRestaurant(
  place: any,
  cityId: string
): Restaurant {
  const cuisineTypes = extractCuisineTypes(place.types || []);
  const famousFor = getFamousDishes(cuisineTypes);

  const restaurant: Restaurant = {
    id: place.place_id,
    placeId: place.place_id,
    name: place.name || 'Unknown Restaurant',
    address: place.formatted_address || '',
    cityId,
    coordinates: {
      latitude: place.geometry?.location?.lat || 0,
      longitude: place.geometry?.location?.lng || 0,
    },
    rating: place.rating || 0,
    reviewCount: place.user_ratings_total || 0,
    priceLevel: place.price_level || 2,
    cuisineTypes,
    isOpenNow: place.opening_hours?.open_now ?? false,
    famousFor,
    safeDishes: {
      vegetarian: [],
      vegan: [],
      glutenFree: [],
      dairyFree: [],
      nutFree: [],
      noBeef: [],
      halal: [],
      kosher: [],
    },
    hours: extractOpeningHours(place.opening_hours),
    photoReference: place.photos?.[0]?.photo_reference,
    imageUrl: place.photos?.[0]?.photo_reference
      ? `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photoreference=${place.photos[0].photo_reference}&key=${API_CONFIG.GOOGLE_PLACES_API_KEY}`
      : undefined,
    dataCachedAt: Date.now(),
  };

  return restaurant;
}

/**
 * Extract readable cuisine types from Google Place types
 */
export function extractCuisineTypes(types: string[]): string[] {
  const CUISINE_TYPE_MAP: Record<string, string> = {
    // Primary categories
    restaurant: 'Restaurant',
    cafe: 'Cafe',
    bakery: 'Bakery',
    bar: 'Bar',
    meal_takeaway: 'Takeaway',
    meal_delivery: 'Delivery',

    // Cuisine types
    french_restaurant: 'French',
    italian_restaurant: 'Italian',
    japanese_restaurant: 'Japanese',
    chinese_restaurant: 'Chinese',
    american_restaurant: 'American',
    mexican_restaurant: 'Mexican',
    indian_restaurant: 'Indian',
    thai_restaurant: 'Thai',
    vietnamese_restaurant: 'Vietnamese',
    korean_restaurant: 'Korean',
    spanish_restaurant: 'Spanish',
    greek_restaurant: 'Greek',
    mediterranean_restaurant: 'Mediterranean',
    middle_eastern_restaurant: 'Middle Eastern',

    // Specific types
    pizza_restaurant: 'Pizzeria',
    sushi_restaurant: 'Sushi',
    hamburger_restaurant: 'Burger Joint',
    seafood_restaurant: 'Seafood',
    steak_house: 'Steakhouse',
    ramen_restaurant: 'Ramen',
    sandwich_shop: 'Sandwiches',
    ice_cream_shop: 'Ice Cream',
    breakfast_restaurant: 'Breakfast',
    brunch_restaurant: 'Brunch',
    fast_food_restaurant: 'Fast Food',
    food_court: 'Food Court',
  };

  const cuisines = new Set<string>();

  types.forEach((type) => {
    const cuisine = CUISINE_TYPE_MAP[type];
    if (cuisine) {
      cuisines.add(cuisine);
    }
  });

  // If no specific cuisines found, add generic "Restaurant"
  if (cuisines.size === 0 && types.includes('restaurant')) {
    cuisines.add('Restaurant');
  }

  return Array.from(cuisines);
}

/**
 * Extract and format opening hours
 */
function extractOpeningHours(
  openingHours: any
): Record<string, string> | undefined {
  if (!openingHours?.weekday_text) {
    return undefined;
  }

  const hours: Record<string, string> = {};

  openingHours.weekday_text.forEach((text: string) => {
    // Format: "Monday: 9:00 AM – 10:00 PM"
    const [day, time] = text.split(': ');
    if (day && time) {
      hours[day] = time;
    }
  });

  return hours;
}

/**
 * Delay helper for rate limiting
 */
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Calculate distance between two coordinates (simplified for mock data)
 * Uses Haversine formula
 */
function calculateMockDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c); // Distance in meters
}

/**
 * Handle API errors with exponential backoff
 */
export async function handleApiError(error: any, retryCount: number = 0): Promise<void> {
  if (error.response?.status === 429 && retryCount < 3) {
    // Rate limit hit - exponential backoff
    const delayMs = Math.pow(2, retryCount) * 1000;
    console.log(`Rate limit hit, retrying in ${delayMs}ms...`);
    await delay(delayMs);
  } else {
    throw error;
  }
}

/**
 * Search for restaurants along a route path
 * Searches around each route point and deduplicates results
 *
 * @param routePath - The route path from daily itinerary
 * @param cityId - The city identifier
 * @param searchRadius - Radius in meters to search around each point (default: 300m)
 * @returns Array of unique restaurants along the route
 */
export async function searchRestaurantsAlongRoute(
  routePath: { points: Array<{ coordinates: { latitude: number; longitude: number } }> },
  cityId: string,
  searchRadius: number = 300
): Promise<Restaurant[]> {
  console.log('[restaurantApiService] Searching restaurants along route');
  console.log('[restaurantApiService] Route points:', routePath.points.length);
  console.log('[restaurantApiService] Search radius:', searchRadius, 'meters');

  if (routePath.points.length === 0) {
    console.warn('[restaurantApiService] No route points provided');
    return [];
  }

  const allRestaurants: Restaurant[] = [];
  const seenIds = new Set<string>();

  // Search around each route point
  for (let i = 0; i < routePath.points.length; i++) {
    const point = routePath.points[i];

    try {
      console.log(`[restaurantApiService] Searching point ${i + 1}/${routePath.points.length}`);

      const restaurants = await searchNearbyRestaurants({
        latitude: point.coordinates.latitude,
        longitude: point.coordinates.longitude,
        radius: searchRadius,
        cityId
      });

      console.log(`[restaurantApiService] Found ${restaurants.length} restaurants at point ${i + 1}`);

      // Deduplicate by restaurant ID
      for (const restaurant of restaurants) {
        if (!seenIds.has(restaurant.id)) {
          seenIds.add(restaurant.id);
          allRestaurants.push(restaurant);
        }
      }

      // Rate limiting: wait between route point searches
      if (i < routePath.points.length - 1) {
        await delay(100);
      }
    } catch (error) {
      console.error(`[restaurantApiService] Failed to search at point ${i + 1}:`, error);
      // Continue with next point instead of failing completely
    }
  }

  console.log('[restaurantApiService] Total unique restaurants found:', allRestaurants.length);
  console.log('[restaurantApiService] Search complete');

  return allRestaurants;
}

/**
 * Get restaurant reviews from Google Places API
 * Cost: $0.017 per request
 * Returns up to 5 most relevant reviews
 */
export async function getRestaurantReviews(
  placeId: string
): Promise<{
  reviews: Array<{ text: string; rating: number; time: number; author_name: string }>;
  editorialSummary?: string;
}> {
  try {
    console.log(`[restaurantApiService] Fetching reviews for place: ${placeId}`);

    const response = await fetch(
      `https://maps.googleapis.com/maps/api/place/details/json?` +
      `place_id=${placeId}&` +
      `fields=reviews,editorial_summary&` +
      `key=${process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY}`
    );

    const data = await response.json();

    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      console.error('[restaurantApiService] Google Places API error:', data.status, data.error_message);
      return { reviews: [] };
    }

    const reviews = data.result?.reviews || [];
    const editorialSummary = data.result?.editorial_summary?.overview;

    console.log(`[restaurantApiService] Fetched ${reviews.length} reviews`);

    return {
      reviews: reviews.map((r: any) => ({
        text: r.text,
        rating: r.rating,
        time: r.time,
        author_name: r.author_name
      })),
      editorialSummary
    };
  } catch (error) {
    console.error('[restaurantApiService] Failed to fetch reviews:', error);
    return { reviews: [] };
  }
}
