export interface Exhibit {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  category?: string;
  location?: string;
}

export interface Museum {
  id: string;
  name: string;
  address: string;
  description: string;
  exhibits: Exhibit[];
}

export interface UserFavorite {
  exhibitId: string;
  timestamp: number;
}

export interface City {
  id: string;
  name: string;
  country: string;
  description: string;
  imageUrl?: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
}

export interface Artwork {
  id: string;
  title: string;
  artist: string;
  year: string; // e.g., "1889" or "1889-1890"
  description: string;
  location: {
    floor: number; // 0 (ground), 1, 2, etc.
    room: string;  // e.g., "Room 32", "Gallery 5"
    coordinates?: { // For map positioning
      x: number;   // percentage: 0-100
      y: number;   // percentage: 0-100
    };
  };
  imageUrl: string; // Local asset path or remote URL
  imageCached?: boolean;
  museumId: string; // e.g., "musee-orsay"
  estimatedViewingMinutes: number; // e.g., 5, 10
}

export interface Tour {
  id: string;
  name: string;
  museumId: string;
  artworkIds: string[]; // Max 10
  createdAt: number;
  optimizedRoute?: ArtworkRoute[]; // Calculated route
  visitedArtworks: string[]; // IDs of visited artworks
  isCompleted: boolean;
}

export interface ArtworkRoute {
  artworkId: string;
  order: number;
  floor: number;
  estimatedCumulativeMinutes: number;
}

export interface DietaryPreferences {
  vegetarian: boolean;
  vegan: boolean;
  glutenFree: boolean;
  dairyFree: boolean;
  nutAllergies: boolean;
  noBeef: boolean;
  halal: boolean;
  kosher: boolean;
  otherAllergies: string; // Free text
}

export interface Restaurant {
  id: string;
  name: string;
  address: string;
  cityId: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  distance?: number; // meters from user
  rating: number; // 0-5
  reviewCount: number; // Number of reviews (for filtering)
  priceLevel: number; // 1-4 ($-$$$$)
  cuisineTypes: string[]; // e.g., ["French", "Bistro"]
  isOpenNow: boolean;
  famousFor: string[]; // e.g., ["Croissants", "Steak frites"]
  safeDishes: {
    vegetarian: string[];
    vegan: string[];
    glutenFree: string[];
    dairyFree: string[];
    nutFree: string[];
    noBeef: string[];
    halal: string[];
    kosher: string[];
  };
  hours?: {
    [day: string]: string; // "Monday": "9:00 AM - 10:00 PM"
  };
  imageUrl?: string;
  photoReference?: string; // Google Photos API reference
  placeId?: string; // Google Place ID for details lookup
  dataCachedAt?: number;
}

// Itinerary-driven restaurant recommendation types
export interface DailyItinerary {
  id: string;
  date: string; // "2025-04-15"
  cityId: string;
  attractions: ItineraryAttraction[];
  createdAt: number;
  updatedAt: number;
}

export interface ItineraryAttraction {
  id: string;
  name: string;
  estimatedTime: string; // "10:00 AM" or "Morning"
  estimatedDuration: number; // minutes
  isPlaceholder: boolean; // For "lunch break" entries
  coordinates?: { latitude: number; longitude: number };
  notes?: string;
}

// Route path for restaurant discovery
export interface RoutePath {
  points: RoutePoint[];
  totalDistance: number; // meters
  estimatedDuration: number; // minutes
}

export interface RoutePoint {
  coordinates: { latitude: number; longitude: number };
  attractionId: string;
  estimatedTime?: string;
  type: 'start' | 'attraction' | 'transit' | 'end';
}

// Enhanced restaurant with context
export interface RestaurantRecommendation extends Restaurant {
  contextScore: number; // 0-100 composite score
  touristTrapScore: number; // 0-100 (higher = more tourist trap)
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  routeContext: {
    position: 'before' | 'after' | 'between';
    nearbyAttraction: string; // "Louvre"
    estimatedTime: string; // "After Louvre (3pm)"
    walkTime: number; // minutes
    routeFit: string; // "5 min walk toward next stop"
  };
  signatureDish?: SignatureDish;
  localTip?: string;
}

export interface SignatureDish {
  name: string;
  price: string; // "€12"
  description?: string;
}

// Token tracking for OpenAI API usage
export interface TokenUsage {
  totalInputTokens: number;
  totalOutputTokens: number;
  parseCount: number;
  lastReset: number; // timestamp
}

// AI-extracted restaurant insights
export interface RestaurantInsights {
  signatureDish?: {
    name: string;
    price: string;
    description?: string;
  };
  localTip?: string;
  touristTrapAnalysis: {
    score: number; // 0-100 (higher = more tourist trap)
    isTouristTrap: boolean;
    reason: string;
  };
  extractedAt: number; // timestamp
  source: 'manual' | 'ai' | 'cache';
}

// Score breakdown for transparency
export interface ScoreBreakdown {
  quality: number;      // 0-30
  authenticity: number; // 0-25
  convenience: number;  // 0-25
  timing: number;       // 0-15
  curation: number;     // 0-5
  total: number;        // 0-100
}

// Enhanced restaurant with AI insights
export interface EnhancedRestaurant extends Restaurant {
  insights?: RestaurantInsights;
  contextScore: number;
  scoreBreakdown?: ScoreBreakdown; // Cached for performance
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  routeContext: {
    position: 'before' | 'after' | 'between';
    nearbyAttraction: string;
    estimatedTime?: string;
    walkTime: number; // minutes
    routeFit: string;
  };
}

// Cache entry for AI-generated data
export interface CachedCityData {
  cityId: string;
  routeHash: string; // Hash of route coordinates
  mealType: string;
  recommendations: EnhancedRestaurant[];
  generatedAt: number;
  expiresAt: number; // 7 days from generation
  cost: number; // Track API cost for analytics
}

export interface UserSettings {
  dietaryPreferences: DietaryPreferences;
  selectedCityId?: string;
}
