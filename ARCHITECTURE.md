# CultureGuide - Architecture Documentation

## Table of Contents
- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Core Systems](#core-systems)
- [Data Flow](#data-flow)
- [Type Definitions](#type-definitions)
- [Configuration](#configuration)
- [Manual Restaurant Data](#manual-restaurant-data)

---

## Overview

CultureGuide is a React Native mobile application that combines two major features:

1. **Restaurant Recommendations**: Helps travelers discover authentic local restaurants along their daily itinerary routes using AI-powered analysis and context-aware ranking
2. **Museum Experiences**: Provides curated museum exhibits, artwork databases with floor plans, and interactive tour building

**Key Restaurant Features**:
- AI-powered itinerary parsing from free-form text
- Route-based restaurant recommendations with 3-tier system (Manual → Cache → AI)
- Tourist trap detection (0-100 score) based on landmark proximity
- Signature dish and local tip extraction
- Meal time awareness with European service windows
- Reservation urgency tracking
- City-specific walk time adjustments
- Dietary preference tracking
- Offline-first architecture with smart caching

**Key Museum Features**:
- Curated museum exhibits with detailed descriptions
- 20+ famous artworks database (Musée d'Orsay)
- Interactive floor plans with zoomable maps
- Custom tour builder (up to 10 artworks per tour)
- Optimized tour routes with time estimates
- Progress tracking for visited artworks

---

## Tech Stack

### Frontend (Mobile App)
- **Framework**: React Native (Expo SDK)
- **Language**: TypeScript (strict mode)
- **Navigation**: expo-router (file-based routing)
- **State Management**: React hooks (useState, useEffect)
- **Storage**: AsyncStorage (local key-value store)
- **Location**: expo-location
- **UI**: React Native components with custom styling
- **Maps**: Custom zoomable maps for museum floor plans

### Backend Server (Optional Proxy)
- **Framework**: Express.js (Node.js)
- **Purpose**: API key security proxy (Google Places, OpenAI, Geocoding)
- **Authentication**: API key middleware (`X-API-Key` header)
- **File**: `backend/server.js` (150+ lines)
- **Status**: Implemented but can be bypassed (app can call APIs directly with `EXPO_PUBLIC_` keys)

### External APIs
- **Google Places API**: Restaurant search, details, reviews
- **Google Geocoding API**: Address to coordinates conversion
- **OpenAI API**: GPT-3.5-turbo for review analysis and itinerary parsing
- **OSRM API**: Realistic walking route generation (with fallback)

### Development Tools
- **Package Manager**: npm
- **Bundler**: Metro (Expo default)
- **Testing**: Jest (unit tests), Expo Go (mobile testing)

---

## Project Structure

```
CultureGuide/
├── app/                        # Screens (expo-router)
│   ├── _layout.tsx
│   ├── index.tsx
│   ├── debug-errors.tsx        # Error debugging screen
│   ├── countries.tsx           # Country selection
│   ├── countries/
│   │   └── [countryCode].tsx   # Country detail
│   ├── cities/
│   │   ├── _layout.tsx
│   │   └── [cityId]/
│   │       ├── _layout.tsx
│   │       ├── index.tsx
│   │       ├── settings.tsx
│   │       ├── exhibits.tsx    # City exhibits
│   │       ├── itinerary.tsx
│   │       └── restaurants/
│   │           ├── _layout.tsx
│   │           ├── index.tsx
│   │           └── [restaurantId].tsx
│   └── exhibits/               # Museum exhibits system
│       ├── _layout.tsx
│       ├── index.tsx           # Exhibits listing
│       └── modern-art-gallery/
│           ├── _layout.tsx
│           ├── index.tsx
│           └── musee-orsay/
│               ├── musee-orsay.tsx
│               ├── artworks/
│               │   └── [artworkId].tsx
│               └── tours/
│                   ├── index.tsx
│                   ├── builder.tsx      # Interactive tour builder
│                   └── [tourId].tsx
│
├── components/                 # Reusable UI components
│   ├── RestaurantCard.tsx
│   ├── RestaurantRecommendationCard.tsx
│   ├── ScoreBreakdownModal.tsx
│   ├── EmptyState.tsx
│   ├── CityCard.tsx
│   ├── DietaryPreferenceToggle.tsx
│   ├── ExhibitCard.tsx         # Museum exhibits
│   ├── ArtworkCard.tsx         # Artwork display
│   ├── TourCard.tsx            # Tour display
│   ├── MapWithMarkers.tsx      # Map with custom markers
│   ├── ZoomableMap.tsx         # Native zoomable map
│   ├── ZoomableMapWeb.tsx      # Web zoomable map
│   ├── SimpleMuseumFloorPlan.tsx
│   ├── CustomMuseumMap.tsx
│   ├── ArtworkMapMarker.tsx
│   └── TourRouteList.tsx
│
├── services/                   # Business logic layer
│   ├── hybridRecommendationEngine.ts  # 3-tier recommendation system
│   ├── aiReviewAnalyzer.ts            # AI insights extraction
│   ├── itineraryParser.ts             # AI itinerary parsing
│   ├── restaurantApiService.ts        # Google Places integration
│   ├── geocodingService.ts            # Address → coordinates
│   ├── locationService.ts             # User location
│   ├── storageService.ts              # AsyncStorage wrapper
│   ├── errorLogger.ts                 # Error logging with breadcrumbs
│   ├── dishesService.ts               # Dietary dish management
│   └── aiDataValidator.ts             # Validate AI-generated data
│
├── utils/                      # Helper functions
│   ├── routePathGenerator.ts        # Generate walking route
│   ├── routeCorridorSearch.ts       # Search along route corridor
│   ├── routingProfileDetector.ts    # Detect city routing profile
│   ├── recommendationRanker.ts      # Context-aware scoring
│   ├── mealTimeResolver.ts          # European meal time windows
│   ├── timeCalculator.ts            # Time estimation
│   ├── mealTimeUtils.ts             # Meal time display helpers
│   ├── mealBreakInserter.ts         # Auto-insert breakfast/lunch/dinner placeholders into itinerary
│   ├── touristTrapDetector.ts       # Landmark proximity analysis (Paris, Rome, Venice)
│   ├── hoursChecker.ts              # isRestaurantOpen() — dynamic open/closed from weeklyHours
│   ├── scoreExplanations.ts         # Human-readable score explanations
│   └── routeOptimizer.ts            # Optimize tour routes
│
├── data/                       # Static/curated data
│   ├── cities.ts               # City definitions
│   ├── sampleData.ts           # Sample itinerary data
│   ├── mockRestaurants.ts      # Mock restaurant data (testing)
│   ├── restaurants/
│   │   ├── paris.ts            # 43 restaurants (25 restaurants, 12 bakeries, 5 patisseries, 1 fromagerie)
│   │   ├── venice.ts           # 15 restaurants (4 bacari, 4 osterie, 4 trattorias, 1 bakery, 2 gelaterias)
│   │   └── rome.ts             # 40 restaurants (25 restaurants, 10 bakeries, 5 patisseries)
│   ├── landmarks/
│   │   ├── paris.ts            # 10 Paris landmarks with tourist magnitude scores
│   │   ├── rome.ts             # 10 Rome landmarks with tourist magnitude scores
│   │   └── venice.ts           # 10 Venice landmarks with tourist magnitude scores
│   └── artworks/
│       └── museeOrsay.ts       # 20 famous artworks with floor plan coordinates
│
├── types/                      # TypeScript type definitions
│   └── index.ts
│
├── config/                     # Configuration
│   ├── api.ts                  # API config constants
│   └── backend.ts              # Backend proxy URLs
│
├── backend/                    # Backend server (optional proxy)
│   └── server.js               # Express.js API proxy with auth
│
├── scripts/                    # One-time utility scripts
│   ├── fetch-real-hours.js     # Fetch real opening hours from Google Places API
│   ├── apply-hours.js          # Apply fetched hours to data files (preview + apply modes)
│   └── output/                 # Script output directory (not committed)
│       ├── real-hours.json     # Raw Google Places hours data
│       └── {city}-hours-update.json  # Per-city preview of hour changes
│
├── __tests__/                  # Unit tests
│   └── scoring/
│       └── recommendationRanker.test.ts  # Regression tests for scoring v4
│
├── .env                        # Frontend config (API keys)
├── .env.example                # Environment variables template
├── package.json
├── tsconfig.json
├── jest.config.js
└── app.json                    # Expo config
```

**Note**: A backend server (`backend/server.js`) exists as an optional API proxy for secure key management. The app can operate in two modes:
1. **With backend**: API calls go through Express.js proxy (secure)
2. **Without backend**: API calls use `EXPO_PUBLIC_` keys directly from app (less secure, easier setup)

---

## Core Systems

### 1. Hybrid Recommendation Engine

**File**: `services/hybridRecommendationEngine.ts`

**Three-Tier Recommendation Strategy**:

```
┌─────────────────────────────────────────────┐
│  Tier 1: Manual Curated Data               │
│  - Free, instant                            │
│  - High quality, pre-vetted                 │
│  - Coverage: 82 restaurants (Paris: 42,     │
│    Venice: 0, Rome: 40)                     │
└──────────────┬──────────────────────────────┘
               │ If insufficient (<3 per meal)
               ↓
┌─────────────────────────────────────────────┐
│  Tier 2: AsyncStorage Cache                 │
│  - Free, instant                            │
│  - Shared across users (same device)        │
│  - 7-day expiration                         │
│  - Keys include SCORING_VERSION             │
└──────────────┬──────────────────────────────┘
               │ Cache miss
               ↓
┌─────────────────────────────────────────────┐
│  Tier 3: AI Generation                      │
│  - Cost: ~$0.16 per meal                    │
│  - Fresh, personalized                      │
│  - Cached for future use                    │
└─────────────────────────────────────────────┘
```

**AI Generation Process** (Tier 3):
1. Search restaurants along route using API_CONFIG.MAX_RESTAURANTS_PER_SEARCH (20) (Google Places API) - bounding box + corridor filter
2. Fetch reviews for each restaurant (Google Places API)
3. AI analyzes reviews in batches of 5 concurrent requests (OpenAI API)
4. Extract insights: signature dish, local tip, tourist trap score
5. Rank by context score using SCORING_VERSION 5 formula
6. Return top 5 per meal type (breakfast: 3)
7. Cache results for 7 days with route hash key

**Cost Breakdown** (per meal):
- Google Places Search: $0.02 (single bounding box)
- Google Places Reviews: 20 × ~$0.007 = ~$0.14
- OpenAI Insights: Included in reviews cost
- **Total**: ~$0.16 per meal

**Note**: Per-review cost is ~$0.007 (not $0.01) based on actual Google Places pricing tiers.

**Cache Key Format**:
```typescript
`@culture_guide:ai_cache:${cityId}:${routeHash}:${mealType}:v${SCORING_VERSION}`
// Example: @culture_guide:ai_cache:paris:48.860_2.338:lunch:v3
```

**Route Hash** (first 5 waypoints):
```typescript
function generateRouteHash(attractions: ItineraryAttraction[]): string {
  const first5 = attractions.slice(0, 5);
  const coordStrings = first5
    .filter(a => a.coordinates)
    .map(a => `${a.coordinates!.latitude.toFixed(3)},${a.coordinates!.longitude.toFixed(3)}`);
  return coordStrings.join('_');
}
```

### 2. Context-Aware Ranking

**File**: `utils/recommendationRanker.ts`

**SCORING_VERSION**: 5 (current version) - Dinner hotel-return bonus + meal service filtering + breakfast support

**Scoring Formula (v5)**:
```typescript
contextScore =
  quality (0-25 pts) +          // Rating (0-5 stars) + review count
  authenticity (0-20 pts) +     // (100 - touristTrapScore) / 5
  convenience (0-43 pts) +      // Distance + route progression + hotel bonuses
  timing (0-15 pts) +           // Appropriate for meal time + open now
  curation (0-5 pts) +          // Source: manual=5, cache=3, ai=0
  accessibilityBonus (0-2 pts)  // No reservation required = +2 bonus

// Total: 0-110 points maximum
// Convenience is 39% of total (43/110) to prioritize walkability
// v4: Restaurants with 0 convenience (>800m from route) are EXCLUDED entirely
// v5: Dinner restaurants near hotel get +5 bonus instead of -15 penalty
// v5: Meal service filter prevents wrong restaurant types per meal
```

**Meal Service Filter (v5)**:
```typescript
// Restaurants are filtered by type BEFORE scoring:
bakery, patisserie → breakfast, snack only
gelateria          → snack only
cafe               → breakfast, lunch, snack
name/cuisine contains breakfast keywords (brasserie, brunch, etc.) → breakfast, lunch, dinner
restaurant, trattoria, pizzeria → lunch, dinner (default)
// Fallback: if 0 breakfast-specific restaurants found, uses top-rated from route
```

**City Walk Time Multiplier** (IMPROVEMENT 3 - v1.1.0):
```typescript
// Applied to all walk time estimates
effectiveWalkTime = rawWalkTime × cityWalkMultiplier

// Values auto-detected from routing profile detour ratio:
Venice: 1.5x  (canals, bridges - detourRatio > 1.8)
Rome:   1.2x  (winding streets - detourRatio > 1.4)
Paris:  1.0x  (grid layout - detourRatio ≤ 1.4)
```

**Convenience Scoring (v4)** (0-43 pts max - 39% of total score):

**Distance Component** (0-43 pts) - After applying city multiplier:
```typescript
distance < 100m  → 43 pts  // Very close [v4: was 20 pts]
distance < 200m  → 38 pts  // 2-3 min walk [v4: was 18 pts]
distance < 400m  → 32 pts  // 5 min walk [v4: was 15 pts]
distance < 600m  → 21 pts  // 7 min walk [v4: was 10 pts]
distance < 800m  → 10 pts  // 10 min walk [v4: was 5 pts]
distance > 800m  → 0 pts   // EXCLUDED ENTIRELY (v4: hard filter, not just 0 score)
```

**v4 CRITICAL FIX**: Restaurants >800m from route return 0 convenience score and are **completely excluded** from ranking. This prevents high-quality but impractical restaurants from ranking first.

**Route Progression Component** (-15 to +5 pts):
```typescript
// Breakfast (v6): hotel distance + direction toward first attraction
//   ≤600m AND on-the-way → +5
//   ≤1000m AND on-the-way → +3
//   too far OR wrong direction → -15
//   fallback (no hotel): 0-33% route progression
//   direction tolerance: 200m backtrack allowed
// Lunch: prefers restaurants in middle third (33-66%)
// Dinner (v5): checks hotel proximity FIRST, then progression zone
//   - If <500m from hotel AND progression < 0.50: +5 pts (hotel-return bonus)
//   - Else if progression >= 0.66: +5 pts (end of route)
//   - Else if progression >= 0.50: +3 pts
//   - Else: -15 pts (wrong zone penalty)
// Wrong zone penalty: -15 pts (e.g., non-hotel dinner restaurant at route start)
```

**v6 FIX**: Previously, breakfast used route point INDEX for zone scoring. A restaurant physically 180m from the hotel could score -15 if its nearest route point was at 40% progression (due to transit point interpolation), while a farther restaurant at 20% progression got +5. Now breakfast uses physical distance to hotel + direction check — restaurants must be ≤1000m from hotel AND on the way toward the first attraction.

**Hotel Proximity Bonuses (v5)** (0-5 pts for breakfast/dinner):
```typescript
// Bonuses only apply if restaurant is <500m from hotel (physical distance)
// Breakfast near hotel: +5 pts (IF <500m from hotel)
// v5 Dinner near hotel: +5 pts (IF <500m from hotel, regardless of progression)
//   Route is one-way (Hotel → Attractions → Last Attraction, no loop back)
//   Tourists return to hotel area for dinner, so near-hotel = good for dinner
```

**v5 FIX**: Previously, dinner restaurants near the hotel got -15 penalty because the hotel is at route progression=0 (start). The "end-of-day hotel bonus" required progression >= 0.66 AND near hotel, which was impossible since the hotel is at the start. Now checks hotel distance first.

### 3. Meal Time Awareness

**File**: `utils/mealTimeResolver.ts`

**European Meal Windows**:
```typescript
breakfast: { start: "07:00", end: "10:30" }
lunch:     { start: "12:00", end: "14:30" }  // Sharp cutoff!
dinner:    { start: "19:00", end: "22:00" }
```

**Urgency States**:
- `upcoming`: Meal window opens in < 60 minutes
- `active`: Currently within meal window
- `closing_soon`: Meal window closes in < 30 minutes
- `closed`: Meal window has passed

**Key Functions**:
```typescript
resolveActiveMeal(currentTime: Date): MealTimeWindow
getMealTimeContext(currentTime: Date): {
  activeMeal: MealTimeWindow,
  nextMeal: MealTimeWindow,
  minutesUntilNext: number
}
getMealTimeWarning(meal, urgency): string
```

**Integration**: `hybridRecommendationEngine.ts` attaches time warnings to recommendations when meal windows are closed.

**Display Helper File**: `utils/mealTimeUtils.ts`
```typescript
// Used by UI components for display labels only
export const MEAL_TIMES = {
  breakfast: '8:00 AM',
  lunch: '12:00 PM',
  dinner: '7:00 PM',
  snack: '3:00 PM'
};
```

### 4. Reservation Urgency Tracking

**Implementation**: Stored in manual restaurant data (IMPROVEMENT 2 - v1.1.0)

**Reservation Levels**:
```typescript
type ReservationRequired = 'none' | 'recommended' | 'essential';

// Example from paris.ts:
reservationRequired: 'essential',
reservationLeadDays: 14,  // Book 2 weeks ahead
reservationNotes: 'Book exactly 2 weeks ahead at 10am, Wednesday releases easiest'
```

**Scoring Impact**:
```typescript
// In recommendationRanker.ts:
if (restaurant.reservationRequired === 'none') {
  accessibilityBonus = 2;  // Bonus for spontaneous dining
}
```

**Coverage**:
- Paris: 15 restaurants tagged with reservation info
- Venice: 3 restaurants tagged
- Rome: 0 restaurants tagged (no reservation data)

### 5. AI Review Analyzer

**File**: `services/aiReviewAnalyzer.ts`

**Input**: Restaurant name, top reviews, editorial summary

**Output**:
```typescript
{
  signatureDish: {
    name: "Carbonara",
    price: "€14",
    description: "Classic Roman recipe"
  },
  localTip: "Reserve ahead for dinner; lunch walk-ins OK",
  touristTrapAnalysis: {
    score: 25,              // 0-100 (0=authentic, 100=tourist trap)
    isTouristTrap: false,   // score >= 70
    reason: "Frequented by locals, fair prices"
  }
}
```

**Processing**: Batch processing with 5 concurrent requests (OpenAI GPT-3.5-turbo)

### 6. Route Path Generator

**File**: `utils/routePathGenerator.ts`

**Purpose**: Generate realistic walking route connecting itinerary attractions

**Algorithm** (with OSRM fallback):
1. Attempt to fetch realistic walking route from OSRM API (5-second timeout)
2. If OSRM succeeds: Use returned GeoJSON geometry points
3. If OSRM fails/times out: Fall back to straight-line interpolation
4. Fallback: Generate transit points every 300m between attractions (max 10 points per segment)

**OSRM Integration**:
```typescript
// OSRM uses [lon, lat] order (opposite of app's [lat, lon])
const url = `http://router.project-osrm.org/route/v1/foot/${coords}?overview=full&geometries=geojson`;
const OSRM_TIMEOUT_MS = 5000;  // 5 second timeout
```

**Fallback Constants**:
```typescript
const TRANSIT_POINT_INTERVAL = 300;  // meters between interpolated points
const MAX_TRANSIT_POINTS_PER_SEGMENT = 10;  // Prevent excessive API calls
```

**Key Functions**:
- `fetchOSRMRoute(coordinates)`: Fetch realistic walking route from OSRM API
- `generateRoutePath(attractions)`: Generate complete route with fallback logic
- `calculateDistance(coord1, coord2)`: Haversine distance calculation

**Output**:
```typescript
{
  points: [
    { latitude: 48.8606, longitude: 2.3376 },  // Attraction 1
    { latitude: 48.8610, longitude: 2.3360 },  // OSRM route point
    { latitude: 48.8614, longitude: 2.3344 },  // OSRM route point
    ...
  ],
  totalDistance: 4200  // meters (actual walking distance)
}
```

**Use Case**: Define search corridor for restaurants along route

### 7. Routing Profile Detector

**File**: `utils/routingProfileDetector.ts`

**Purpose**: Auto-detect city navigation characteristics (v1.1.0)

**Detection Logic**:
```typescript
// Compare actual walking route to straight-line distance
detourRatio = actualDistance / straightLineDistance

// Classify city:
if (detourRatio > 1.8) {
  cityWalkMultiplier = 1.5;  // Venice (canals/bridges)
  reason = "Complex navigation (canals, hills, or winding streets)";
} else if (detourRatio > 1.4) {
  cityWalkMultiplier = 1.2;  // Rome (winding streets)
  reason = "Moderate detours (winding streets)";
} else {
  cityWalkMultiplier = 1.0;  // Paris (grid layout)
  reason = "Direct walkable routes (grid streets)";
}
```

**Output**:
```typescript
interface RoutingProfile {
  corridorMeters: number;        // Search radius (200-800m)
  engine: 'osrm' | 'graphhopper';
  detourRatio: number;
  reason: string;
  cityWalkMultiplier: number;    // Walk time adjustment factor
}
```

### 8. Route Corridor Search

**File**: `utils/routeCorridorSearch.ts`

**Purpose**: Search restaurants within corridor around route path using bounding box + distance filtering

**Exported Functions**:

```typescript
getRouteBoundingBox(
  route: RoutePath,
  bufferMeters: number = 400  // Default corridor width
): BoundingBox
```
Returns bounding box (north/south/east/west) expanded by bufferMeters using haversine-based meter-to-degree conversion.

```typescript
filterByRouteProximity(
  restaurants: Restaurant[],
  route: RoutePath,
  maxMeters: number = 350  // Default max distance from route
): Restaurant[]
```
Filters restaurants by perpendicular distance to route segments. Only keeps restaurants within maxMeters of actual route path.

**Note on Dual Filtering**: Restaurants are filtered twice:
1. First at 350m by `filterByRouteProximity()` (removes restaurants far from route)
2. Later at 800m by `calculateConvenienceScore()` (scores 0 for restaurants >800m, though none survive first filter)

The second filter is a safety check and scoring threshold, but effectively redundant since nothing >350m passes the first filter.

**BoundingBox Structure**:
```typescript
{
  north: number;   // Latitude (degrees)
  south: number;   // Latitude (degrees)
  east: number;    // Longitude (degrees)
  west: number;    // Longitude (degrees)
}
```

**Algorithm**:
1. Calculate min/max lat/lon from route points
2. Convert buffer meters to degrees (latitude-dependent for longitude)
3. Expand bounding box by buffer
4. Filter restaurants by calculating perpendicular distance to each route segment
5. Only keep restaurants within maxMeters of route

### 9. How Route Search Systems Connect

**Integration of Route Generation → Profile Detection → Corridor Search → API Call**

This diagram shows how the route-based restaurant search flows through multiple systems:

```
1. routePathGenerator.generateRoutePath(attractions)
   ↓ Returns: RoutePath with OSRM waypoints (or straight-line fallback)

2. routingProfileDetector.detectRoutingProfile(cityId, attractions)
   ↓ Calculates: detourRatio = OSRM distance / straight-line distance
   ↓ Returns: RoutingProfile {
   ↓   corridorMeters: 150-400m (based on detourRatio),
   ↓   cityWalkMultiplier: 1.0-1.5x
   ↓ }

3. routeCorridorSearch.getRouteBoundingBox(routePath, corridorMeters + 100)
   ↓ Returns: BoundingBox { north, south, east, west }

4. restaurantApiService.searchRestaurantsAlongRoute(routePath, cityId, corridorMeters)
   ↓ Step 4a: Calculate center and radius to cover entire bounding box
   ↓ Step 4b: Call searchNearbyRestaurants(center, radius)
   ↓            → Google Places API (single call for entire route)
   ↓            → Capped at min(calculatedRadius, 5000m)
   ↓ Step 4c: filterByRouteProximity(results, routePath, corridorMeters)
   ↓            → Remove restaurants in bounding box corners
   ↓ Returns: Restaurant[] (within corridor along route)

5. hybridRecommendationEngine uses results for AI insights extraction
```

**Key Insight**: The system uses a **bounding box search** (single Google Places API call) followed by **perpendicular distance filtering** to efficiently find restaurants along the route. This is much cheaper than searching at every waypoint.

### 10. Time Calculator

**File**: `utils/timeCalculator.ts`

**Purpose**: Calculate sequential times for itinerary attractions

**Constants**:
```typescript
WALKING_SPEED_KM_PER_HOUR = 5;        // 5 km/h
MINUTES_PER_KM_WALKING = 12;          // 12 min/km
WALKING_TIME_THRESHOLD_MINUTES = 15;  // If >15 min, assume transit
TRANSIT_TIME_BASE_MINUTES = 20;       // Base transit time (wait + ride)
TRANSIT_TIME_PER_KM = 5;              // Additional transit time per km
```

**Logic**:
```typescript
// For each attraction pair:
distance = calculateDistance(from, to);
walkTime = distance / 1000 * 12;  // minutes

if (walkTime <= 15) {
  travelTime = ceil(walkTime);
  mode = 'walking';
} else {
  travelTime = 20 + (distance / 1000 * 5);
  mode = 'transit';
}
```

### 11. Storage Service

**File**: `services/storageService.ts`

**Purpose**: Wrapper around AsyncStorage with type safety

**Key Methods**:
- `getItem(key)` / `setItem(key, value)` - Basic storage
- `getCachedRestaurants(cityId)` - Get nearby restaurants
- `getItinerary(date, cityId)` - Get saved itinerary
- `getDietaryPreferences()` - Get user dietary restrictions

**Storage Keys** (examples from usage):
```typescript
// Itineraries
`itinerary_${date}_${cityId}`

// Nearby restaurants cache (24-hour TTL)
`@culture_guide:restaurant_cache:${cityId}`

// AI-generated recommendations (7-day TTL)
`@culture_guide:ai_cache:${cityId}:${routeHash}:${mealType}:v${SCORING_VERSION}`

// Dietary preferences (persistent)
`dietary_preferences`
```

### 12. Itinerary Parser

**File**: `services/itineraryParser.ts`

**Purpose**: Convert free-form text into structured itinerary using OpenAI

**Input** (free-form text):
```
Morning: Louvre Museum
Lunch at local cafe
Afternoon: Eiffel Tower
Evening: Seine river walk
```

**Output** (structured):
```typescript
[
  { name: "Louvre Museum", estimatedDuration: 180 },
  { name: "Eiffel Tower", estimatedDuration: 120 },
  { name: "Lunch Break", estimatedDuration: 60, isPlaceholder: true },  // auto-inserted
  { name: "Seine river walk", estimatedDuration: 90 }
]
```

**Processing**:
1. Send text to OpenAI GPT-3.5-turbo (AI does NOT insert meal breaks)
2. Parse structured response
3. Geocode each attraction using Google Geocoding API (skips placeholders)
4. Calculate sequential times with travel time (`timeCalculator.ts`)
5. **Auto-insert meal breaks** (`mealBreakInserter.ts`) — scans timed attractions, inserts Breakfast (7:00–10:00), Lunch (12:00–14:30), and Dinner (19:00–22:00) at the correct slot if the itinerary spans those windows. Skips insertion if user already has a meal venue in that window.

**Meal Break Insertion** (`utils/mealBreakInserter.ts`):
- Runs client-side after time calculation, not via AI
- Breakfast: inserted when itinerary spans 7:00–10:00 (45 min duration). Placed just before the first attraction (e.g., 9:00 AM start → breakfast at 8:15 AM)
- Lunch: inserted when itinerary spans 12:00–14:30 (60 min duration)
- Dinner: inserted when itinerary spans 19:00–22:00 (75 min duration)
- Skips if a meal-related attraction already exists in the window
- Placeholders have no coordinates — skip geocoding and travel time indicators

### 13. Backend API Proxy Server

**File**: `backend/server.js`

**Purpose**: Optional secure proxy for API calls to protect API keys from client-side exposure

**Architecture**: Express.js server with API key authentication

**Key Features**:
```typescript
// Authentication middleware
function authenticateApiKey(req, res, next) {
  const clientApiKey = req.headers['x-api-key'];
  if (!clientApiKey || clientApiKey !== API_KEY) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  next();
}
```

**Endpoints**:
```typescript
// OpenAI proxies
POST /api/ai/analyze-review
POST /api/ai/parse-itinerary

// Google Places proxies
POST /api/places/search
GET  /api/places/details/:placeId
GET  /api/places/photo/:photoReference

// Google Geocoding proxy
POST /api/geocoding/lookup

// Health check (public)
GET  /health
```

**Environment Variables** (backend/.env):
```bash
OPENAI_API_KEY=sk-...
GOOGLE_PLACES_API_KEY=AIza...
API_KEY=your-backend-api-key  # For client authentication
PORT=3000
ALLOWED_ORIGINS=http://localhost:19006,exp://...
```

**Client Configuration** (`config/backend.ts`):
```typescript
export const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:3000';
export const API_KEY = process.env.EXPO_PUBLIC_API_KEY || '';

export const API_ENDPOINTS = {
  ai: {
    analyzeReview: `${BACKEND_URL}/api/ai/analyze-review`,
    parseItinerary: `${BACKEND_URL}/api/ai/parse-itinerary`,
  },
  places: {
    search: `${BACKEND_URL}/api/places/search`,
    details: (placeId) => `${BACKEND_URL}/api/places/details/${placeId}`,
    photo: (photoRef) => `${BACKEND_URL}/api/places/photo/${photoRef}`,
  },
  geocoding: {
    lookup: `${BACKEND_URL}/api/geocoding/lookup`,
  },
};
```

**Usage**:
```typescript
// App detects backend mode vs direct mode
const apiKey = API_CONFIG.GOOGLE_PLACES_API_KEY;

if (apiKey === 'backend-secured') {
  // Backend mode: Use backend endpoints
  const response = await fetch(API_ENDPOINTS.places.search, {
    method: 'POST',
    headers: { 'X-API-Key': API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ location, radius, type: 'restaurant' })
  });
} else {
  // Direct mode: Call Google API directly
  const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?...`;
  const response = await fetch(url);
}
```

**Timeouts**:
- OpenAI client: 45 seconds (`timeout: 45000` in OpenAI constructor)
- Frontend fetch: 60 seconds (AbortController in `itineraryParser.ts`)

**Security Features**:
- API key validation on all routes (except /health)
- CORS configuration
- Input validation (max lengths, format checks)
- Rate limiting (external API rate limits respected)
- Error logging without exposing internal details

**Deployment**: Not deployed by default. For development, run:
```bash
cd backend
npm install
node server.js
```

### 15. Tourist Trap Detector

**File**: `utils/touristTrapDetector.ts`

**Purpose**: Calculate tourist trap scores based on proximity to major landmarks

**Algorithm**:
```typescript
// For each restaurant:
1. Load city landmarks (e.g., Eiffel Tower, Louvre, Notre-Dame)
2. Calculate distance to each landmark
3. Apply distance decay formula:
   influence = landmarkMagnitude × (1 - min(distance / 500m, 1.0))
4. Sum influences from all landmarks
5. Cap final score at 100
```

**Example**:
- Restaurant 50m from Eiffel Tower (magnitude: 100) → score: 90+
- Restaurant 300m from Louvre (magnitude: 95) → score: 40-50
- Restaurant 1km from all landmarks → score: 5-15

**Integration**: Used by `recommendationRanker.ts` to filter out tourist traps (score ≥ 70).

### 14. Museum & Exhibits System

**Purpose**: Provide curated museum experiences separate from restaurant recommendations

**Components**:

#### Exhibits Listing (`app/exhibits/`)
- Browse museum collections (Ancient Civilizations, Modern Art, Natural History)
- Each exhibit has title, description, routing path
- Navigation to detailed museum views

#### Museum Detail (`app/exhibits/modern-art-gallery/musee-orsay.tsx`)
- Display museum information
- List featured artworks
- Access to tour builder

#### Artwork Database (`data/artworks/museeOrsay.ts`)
**Coverage**: 20 famous artworks from Musée d'Orsay
- Artists: Renoir, Van Gogh, Manet, Degas, Monet, etc.
- Each artwork includes:
  - Title, artist, year, description
  - Floor location (0, 2, or 5)
  - Room number
  - Floor plan coordinates (x, y percentages for mapping)
  - Image URL (Wikipedia Commons)
  - Estimated viewing time (5-10 minutes)

**Example**:
```typescript
{
  id: 'bal-du-moulin-galette',
  title: 'Bal du moulin de la Galette',
  artist: 'Pierre-Auguste Renoir',
  year: '1876',
  location: {
    floor: 5,
    room: 'Room 32',
    coordinates: { x: 35, y: 20 } // Floor 5, left-center
  },
  imageUrl: 'https://...',
  estimatedViewingMinutes: 10
}
```

#### Interactive Floor Plans
**Components**:
- `ZoomableMap.tsx` / `ZoomableMapWeb.tsx`: Pinch-to-zoom museum floor plans
- `SimpleMuseumFloorPlan.tsx`: Simplified floor plan display
- `CustomMuseumMap.tsx`: Custom museum map with artwork markers
- `ArtworkMapMarker.tsx`: Interactive artwork location markers

**Features**:
- Visual floor layout (Floor 0: Ground/Red, Floor 2: Middle/Blue, Floor 5: Top/Blue)
- Tap artwork markers to view details
- Pan and zoom for navigation

#### Tour Builder (`app/exhibits/modern-art-gallery/musee-orsay/tours/builder.tsx`)
**Purpose**: Create custom museum tours with optimized routes

**Features**:
1. Select up to 10 artworks from collection
2. Automatic route optimization (minimize floor changes)
3. Calculate estimated tour duration
4. Save tours for later visits
5. Track visited artworks during tour

**Route Optimization** (`utils/routeOptimizer.ts`):
```typescript
Algorithm:
1. Group artworks by floor
2. Minimize floor transitions
3. Optimize walking path within each floor
4. Calculate cumulative time estimates
```

**Data Structure**:
```typescript
interface Tour {
  id: string;
  name: string;
  museumId: string;
  artworkIds: string[];        // Max 10
  createdAt: number;
  optimizedRoute?: ArtworkRoute[];
  visitedArtworks: string[];   // Track progress
  isCompleted: boolean;
}

interface ArtworkRoute {
  artworkId: string;
  order: number;
  floor: number;
  estimatedCumulativeMinutes: number;
}
```

#### Tour Execution (`app/exhibits/modern-art-gallery/musee-orsay/tours/[tourId].tsx`)
- Display optimized route list
- Show floor plan with route overlay
- Mark artworks as visited
- Track tour completion

**Storage**: Tours saved to AsyncStorage via `storageService.ts`

### 17. Landmarks System

**Files**: `data/landmarks/paris.ts`, `data/landmarks/rome.ts`, `data/landmarks/venice.ts`

**Purpose**: Define major tourist attractions for tourist trap detection and geocoding

**Coverage**: 30 landmarks across 3 cities

**Paris** (10 landmarks):
- Eiffel Tower (100), Louvre Museum (95), Notre-Dame (90), Arc de Triomphe (85), Sacré-Cœur (80), Versailles (90), Musée d'Orsay (75), Champs-Élysées (70), Sainte-Chapelle (70), Panthéon (65)

**Rome** (10 landmarks):
- Colosseum (100), Vatican Museums (95), Trevi Fountain (90), Pantheon (85), Spanish Steps (85), Roman Forum (80), Piazza Navona (75), Castel Sant'Angelo (70), Borghese Gallery (65), Trastevere (60)

**Venice** (10 landmarks):
- St. Mark's Square (100), Rialto Bridge (95), Doge's Palace (90), Bridge of Sighs (80), Grand Canal (75), Accademia Gallery (70), Murano (70), Santa Maria della Salute (65), Burano (65), Harry's Bar Area (60)

**Data Structure**:
```typescript
interface Landmark {
  id: string;
  name: string;
  coordinates: { latitude: number; longitude: number };
  aliases: string[];           // Alternative names
  touristMagnitude: number;    // 0-100, used for tourist trap detection
}
```

**Usage**:
- Loaded by `touristTrapDetector.ts` via `LANDMARKS_BY_CITY[cityId]` to calculate restaurant tourist trap scores
- Loaded by `geocodingService.ts` via `findLandmarkByNameInCity()` as Tier 1 geocoding (instant, free)

**Fuzzy Matching** (`findLandmarkByName` in paris.ts):
- Exact match first (name or aliases, case-insensitive)
- Fuzzy match with **0.8 threshold** (character-based similarity)
- Contains check: if shorter string is fully contained in longer → 0.8 score
- **WARNING**: The similarity function uses simple character existence counting, not edit distance. The 0.8 threshold prevents false positives like "Atlantis" matching "Panthéon" (0.625 score) but is not a robust similarity metric.
- **Note**: Rome and Venice use exact + alias matching only (no fuzzy matching)

### 18. Additional Services

#### Error Logger (`services/errorLogger.ts`)
**Purpose**: Centralized error logging with breadcrumbs and performance tracking

**Features**:
- Error logging with stack traces
- Breadcrumb trail (user actions before error)
- Performance tracking (API calls, screen loads)
- Context capture (user state, app version)

**Usage**:
```typescript
addBreadcrumb('recommendation_tier', 'Tier 1: Checking manual curation', {...});
trackPerformance('getRestaurantRecommendations', duration, success, {...});
```

#### Dishes Service (`services/dishesService.ts`)
**Purpose**: Manage dietary dish recommendations

**Features**:
- Track safe dishes for dietary restrictions
- Filter restaurants by dietary preferences
- Display safe dish count badges

#### AI Data Validator (`services/aiDataValidator.ts`)
**Purpose**: Validate AI-generated restaurant data

**Features**:
- Schema validation (required fields present)
- Data quality checks (rating 0-5, coordinates valid)
- Tourist trap score bounds (0-100)
- Reject malformed AI responses

---

## Data Flow

### Flow 1: Restaurant Recommendation Generation

```
User views "Today's Route" tab
         ↓
loadItineraryRecommendations()
         ↓
getAllMealsRecommendations(cityId, routePath, attractions)
         ↓
For each meal (breakfast, lunch, dinner):
         ↓
getRestaurantRecommendations(mealType, routePath, attractions)
         ↓
    ┌────────────────────┐
    │  Tier 1: Manual    │ → Found ≥3? → Rank & return (cost: $0)
    │  Curated Data      │
    └─────────┬──────────┘
              ↓ Not enough
    ┌────────────────────┐
    │  Tier 2: Cache     │ → Found ≥3? → Rank & return (cost: $0)
    │  (7 days, vN)      │
    └─────────┬──────────┘
              ↓ Cache miss
              ↓ Cache miss
    ┌────────────────────┐
    │  Tier 3: Generate  │
    │  with AI           │
    └─────────┬──────────┘
              ↓
Generate bounding box from route + corridor
              ↓
searchRestaurantsAlongRoute() → API_CONFIG.MAX_RESTAURANTS_PER_SEARCH (20) restaurants
              ↓
fetchReviewsForRestaurants() → Google Places API
              ↓
batchExtractInsights() → OpenAI API (5 concurrent)
              ↓
rankRestaurantsForMeal() → Apply SCORING_VERSION 5
              ↓
Take top 5 (breakfast: top 3)
              ↓
Cache with route hash key + SCORING_VERSION
              ↓
Return (cost: ~$0.16 per meal)
```

**Note**: N = current SCORING_VERSION (v5 as of this writing). Bumping SCORING_VERSION automatically invalidates old cache.

### Flow 2: Restaurant Detail View

```
User taps restaurant card
         ↓
Navigate to /cities/[cityId]/restaurants/[restaurantId]
         ↓
loadRestaurant()
         ↓
┌──────────────────────────────────────┐
│ 1. Check nearby cache                │
│    @culture_guide:restaurant_cache   │
└───────────┬──────────────────────────┘
            ↓ Not found
┌──────────────────────────────────────┐
│ 2. Check AI caches                   │
│    Search all breakfast/lunch/dinner │
│    caches for matching restaurant ID │
└───────────┬──────────────────────────┘
            ↓ Found
Display restaurant details
```

**Note**: The detail screen searches multiple AI cache keys to find the restaurant. Cache keys include meal type, so breakfast recommendations are cached separately from lunch/dinner.

### Flow 3: Museum Tour Building

```
User browses Exhibits → Modern Art Gallery → Musée d'Orsay
         ↓
Loads 20 artworks from data/artworks/museeOrsay.ts
         ↓
User taps "Create Tour" button
         ↓
Navigate to /exhibits/modern-art-gallery/musee-orsay/tours/builder
         ↓
User selects artworks (up to 10)
         ↓
┌──────────────────────────────────────┐
│ Route Optimization                   │
│ (utils/routeOptimizer.ts)            │
│                                      │
│ 1. Group artworks by floor           │
│ 2. Minimize floor transitions        │
│ 3. Optimize walking path per floor   │
│ 4. Calculate time estimates          │
└───────────┬──────────────────────────┘
            ↓
Generate optimized route:
  ArtworkRoute[] {
    artworkId, order, floor,
    estimatedCumulativeMinutes
  }
            ↓
Save tour to AsyncStorage:
  @culture_guide:tours:${tourId}
            ↓
Navigate to /exhibits/.../tours/[tourId]
            ↓
Display tour with:
  - Optimized route list
  - Floor plan with route overlay
  - Progress tracking (visited checkboxes)
```

### Flow 4: Artwork Detail View

```
User taps artwork in gallery or on floor plan
         ↓
Navigate to /exhibits/modern-art-gallery/musee-orsay/artworks/[artworkId]
         ↓
Load artwork from museeOrsay.ts by ID
         ↓
Display:
  - Full-size image
  - Title, artist, year
  - Description (1-2 paragraphs)
  - Location: Floor X, Room Y
  - Estimated viewing time
  - Floor plan with highlighted position
```

---

## Type Definitions

### Key Interfaces

**File**: `types/index.ts`

```typescript
// City
interface City {
  id: string;
  name: string;
  country: string;
  coordinates: { latitude: number; longitude: number };
}

// Itinerary
interface DailyItinerary {
  id: string;
  date: string;  // "2025-04-15"
  cityId: string;
  attractions: ItineraryAttraction[];
  hotelLocation?: {
    name: string;
    coordinates: { latitude: number; longitude: number };
    source: 'user_provided' | 'inferred_from_first_attraction';
  };
  createdAt: number;
  updatedAt: number;
}

interface ItineraryAttraction {
  id: string;
  name: string;
  estimatedTime: string;     // "10:00 AM" or "Morning"
  estimatedDuration: number;  // minutes
  isPlaceholder: boolean;     // For "lunch break" entries
  coordinates?: { latitude: number; longitude: number };
  notes?: string;
}

// Restaurant
interface Restaurant {
  id: string;
  name: string;
  address: string;
  cityId: string;
  coordinates: { latitude: number; longitude: number };
  distance?: number;  // meters from user
  rating: number;     // 0-5
  reviewCount: number;
  priceLevel: number; // 1-4 ($-$$$$)
  cuisineTypes: string[];
  isOpenNow: boolean;   // Dynamic via isRestaurantOpen(weeklyHours, new Date())
  weeklyHours?: {       // Structured operating hours per day
    [day: string]: { open: string; close: string }[] | 'closed';
  };
  placeId?: string;   // Google Place ID
  imageUrl?: string;
  openingHours?: string[];
  // Dietary information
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
  // IMPROVEMENT 2: Reservation urgency (v1.1.0)
  reservationRequired?: 'none' | 'recommended' | 'essential';
  reservationLeadDays?: number;
  reservationNotes?: string;
}

// Enhanced Restaurant (with AI insights + context)
interface EnhancedRestaurant extends Restaurant {
  contextScore: number;  // 0-110 typical maximum
  scoreBreakdown?: {
    quality: number;      // 0-30
    authenticity: number; // 0-25
    convenience: number;  // 0-33 (includes progression and hotel bonuses)
    timing: number;       // 0-15
    curation: number;     // 0-5
    total: number;        // 0-110 typical maximum
  };
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  routeContext: {
    position: 'before' | 'after' | 'between';
    nearbyAttraction: string;
    estimatedTime?: string;
    walkTime: number;  // minutes (after cityWalkMultiplier)
    routeFit: string;  // "5 min walk toward next stop"
    distanceFromRoute?: number;  // meters
  };
  insights?: {
    signatureDish?: {
      name: string;
      price: string;
      description?: string;
    };
    localTip?: string;
    touristTrapAnalysis: {
      score: number;          // 0-100
      isTouristTrap: boolean; // score >= 70
      reason: string;
    };
    extractedAt: number;
    source: 'manual' | 'ai' | 'cache';
  };
  // IMPROVEMENT 1: Meal time awareness (v1.1.0)
  timeWarning?: string;  // "⚠️ Lunch service closed (ended at 2:30 PM)"
  urgency?: 'upcoming' | 'active' | 'closing_soon' | 'closed';
  // IMPROVEMENT 2: Reservation urgency (v1.1.0)
  reservationUrgency?: {
    required: 'none' | 'recommended' | 'essential';
    leadDays?: number;
    notes?: string;
    warningMessage: string;  // "Book at least 2 weeks ahead for April"
  };
}

// Route Path
interface RoutePath {
  points: Array<{ latitude: number; longitude: number }>;
  totalDistance: number;  // meters
  estimatedDuration?: number;  // minutes
}

// Routing Profile (v1.1.0 - IMPROVEMENT 3)
interface RoutingProfile {
  corridorMeters: number;         // Search radius: 200-800m
  engine: 'osrm' | 'graphhopper';
  detourRatio: number;            // Walking distance / straight-line distance
  reason: string;                 // Human-readable explanation
  cityWalkMultiplier: number;     // 1.0=Paris, 1.2=Rome, 1.5=Venice
}

// Meal Time (v1.1.0 - IMPROVEMENT 1)
interface MealTimeWindow {
  meal: 'breakfast' | 'lunch' | 'dinner' | 'none';
  windowStart: string;  // "07:00"
  windowEnd: string;    // "10:30"
  urgency: 'upcoming' | 'active' | 'closing_soon' | 'closed';
}

// Dietary Preferences
interface DietaryPreferences {
  vegetarian: boolean;
  vegan: boolean;
  glutenFree: boolean;
  dairyFree: boolean;
  nutAllergies: boolean;
  noBeef: boolean;
  halal: boolean;
  kosher: boolean;
  otherAllergies: string;  // Free text
}

// Museum & Exhibits
interface Exhibit {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  category?: string;
  location?: string;
}

interface Museum {
  id: string;
  name: string;
  address: string;
  description: string;
  exhibits: Exhibit[];
}

interface Artwork {
  id: string;
  title: string;
  artist: string;
  year: string;              // "1889" or "1889-1890"
  description: string;
  location: {
    floor: number;           // 0 (ground), 1, 2, etc.
    room: string;            // "Room 32", "Gallery 5"
    coordinates?: {          // For floor plan mapping
      x: number;             // percentage: 0-100
      y: number;             // percentage: 0-100
    };
  };
  imageUrl: string;
  imageCached?: boolean;
  museumId: string;          // "musee-orsay"
  estimatedViewingMinutes: number;
}

interface Tour {
  id: string;
  name: string;
  museumId: string;
  artworkIds: string[];      // Max 10
  createdAt: number;
  optimizedRoute?: ArtworkRoute[];
  visitedArtworks: string[]; // IDs of visited artworks
  isCompleted: boolean;
}

interface ArtworkRoute {
  artworkId: string;
  order: number;
  floor: number;
  estimatedCumulativeMinutes: number;
}

// Landmarks (for tourist trap detection)
interface Landmark {
  id: string;
  name: string;
  coordinates: { latitude: number; longitude: number };
  aliases: string[];         // Alternative names users might use
  touristMagnitude: number;  // 0-100, used for tourist trap detection
}
```

---

## Setup

### Prerequisites
- Node.js (v16 or later)
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- Google Places API Key (see Security Note below)

### Environment Variables

**Required**: Create a `.env` file in the project root:

```bash
# Google Places API Key (used for restaurant search and reviews)
EXPO_PUBLIC_GOOGLE_PLACES_API_KEY=your_api_key_here

# OpenAI API Key (used for itinerary parsing and AI review analysis)
# Get your API key from: https://platform.openai.com/api-keys
EXPO_PUBLIC_OPENAI_API_KEY=your_openai_api_key_here
```

**SECURITY WARNING**: Variables prefixed with `EXPO_PUBLIC_` are embedded in the app bundle and visible to users who decompile the app. Both API keys are exposed. See Security Note below for details.

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm start

# Run on iOS simulator
npm run ios

# Run on Android emulator
npm run android
```

### First Launch
1. The app will request location permissions (required for "Near You Now" feature)
2. Create a new itinerary or load sample itinerary for Paris/Rome
3. Recommendations will use Manual → Cache → AI tier system

---

## Configuration

### API Config

**File**: `config/api.ts`

```typescript
export const API_CONFIG = {
  // Google Places API Key
  GOOGLE_PLACES_API_KEY: process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY || 'backend-secured',

  // Search parameters
  SEARCH_RADIUS_METERS: 5000,      // NOT USED - This config value is never referenced
                                    // The 5km limit is hardcoded in restaurantApiService.ts:395
                                    // as `Math.min(radius, 5000)` per Google Places API limits
  MIN_RATING: 4.2,                 // Minimum restaurant rating
  MIN_REVIEW_COUNT: 100,           // Minimum number of reviews

  // Cache settings
  CACHE_TTL_HOURS: 24,             // Restaurant cache Time-To-Live
  LOCATION_CACHE_MINUTES: 5,       // Location cache freshness
  LOCATION_STALENESS_METERS: 500,  // Re-fetch if user moves >500m

  // API rate limiting
  PLACE_DETAILS_DELAY_MS: 100,     // Delay between Place Details API calls
  MAX_RESTAURANTS_PER_SEARCH: 20,  // Limit results to stay within free tier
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
```

---

## Manual Restaurant Data

### Coverage by City

**Paris** (`data/restaurants/paris.ts`):
- **Restaurants**: 25 (paris-1 through paris-25)
- **Bakeries**: 12 (paris-26 through paris-37)
- **Patisseries**: 5 (paris-38 through paris-42)
- **Total**: 42 establishments

**Data Structure**:
```typescript
export const parisSignatureDishes: Record<string, {
  name: string;
  price: string;
  description?: string;
}>;

export const parisLocalTips: Record<string, string>;

export const parisRestaurantMetadata: Record<string, {
  name: string;
  address: string;
  coordinates: { latitude: number; longitude: number };
  neighborhood: string;
  type: 'restaurant' | 'bakery' | 'patisserie';
  cuisineTypes: string[];
  rating: number;
  reviewCount: number;
}>;

export function getParisRestaurants(): EnhancedRestaurant[];
```

**Reservation Data** (IMPROVEMENT 2):
- 6 restaurants tagged as `essential` reservations (21-60 days ahead)
- 9 restaurants tagged as `recommended` reservations (3-14 days ahead)
- 2 patisseries with tearoom reservations
- Remaining establishments: walk-in friendly (no reservation needed)

**Venice** (`data/restaurants/venice.ts`):
- **Bacari**: 4 (venice-1, venice-2, venice-4, venice-6)
- **Osterie/Seafood**: 4 (venice-3, venice-5, venice-9, venice-12)
- **Trattorias/Traditional**: 4 (venice-7, venice-8, venice-10, venice-11)
- **Bakery/Pizza**: 1 (venice-13)
- **Gelaterias**: 2 (venice-14, venice-15)
- **Total**: 15 establishments
- **Neighborhoods**: San Polo, Dorsoduro, Castello, Cannaregio, Torcello, San Marco

**Reservation Data**: 3 restaurants tagged `essential` (Testiere, Corte Sconta, Dalla Marisa), 2 `recommended`

**Data Structure**: Same as Paris/Rome (signature dishes, local tips, metadata, weeklyHours)

**Rome** (`data/restaurants/rome.ts`):
- **Restaurants**: 25 (rome-1 through rome-25)
- **Bakeries**: 10 (rome-26 through rome-35)
- **Patisseries**: 5 (rome-36 through rome-40)
- **Total**: 40 establishments

**Data Structure**: Same as Paris (signature dishes, local tips, metadata)

**No Reservation Data**: Rome manual data does not include reservation urgency fields.

### Total Manual Coverage

- **Paris**: 42 restaurants
- **Venice**: 15 restaurants (bacari, osterie, trattorias, gelaterias)
- **Rome**: 40 restaurants
- **Total**: 97 restaurants across 3 cities

---

## Components

### Restaurant Components

#### RestaurantCard

**File**: `components/RestaurantCard.tsx`

**Purpose**: Display restaurant in "Near You Now" list view

**Props**:
```typescript
interface RestaurantCardProps {
  restaurant: Restaurant;
  userPreferences: DietaryPreferences;
  onPress: () => void;
}
```

**Features**:
- Image thumbnail
- Name, rating, review count
- Cuisine type chips (up to 3)
- Distance, price level
- Open/closed status badge
- Safe dishes count (if user has dietary preferences)

#### RestaurantRecommendationCard

**File**: `components/RestaurantRecommendationCard.tsx`

**Purpose**: Context-rich card for itinerary-based recommendations

**Props**:
```typescript
interface Props {
  recommendation: EnhancedRestaurant;
  cityId: string;
}
```

**Features**:
- Image with context badge (meal time display)
- Tourist trap warning badge (if score ≥ 70)
- Meal type badge (☀️ BREAKFAST / 🍽️ LUNCH / 🌙 DINNER)
- Tappable score badge (shows ScoreBreakdownModal)
- Name, rating
- Route fit description ("📍 5 min walk from Louvre")
- Address (for verification)
- Signature dish (if available)
- Local tip (💡 icon, if available)
- Cuisine type chips
- Debug info (in __DEV__ mode): score breakdown, coordinates, tourist trap score

**Performance**: Memoized with React.memo (only re-renders if restaurant ID or contextScore changes)

#### ScoreBreakdownModal

**File**: `components/ScoreBreakdownModal.tsx`

**Purpose**: Display detailed restaurant context score breakdown

**Props**:
```typescript
interface Props {
  visible: boolean;
  onClose: () => void;
  restaurant: EnhancedRestaurant;
  scoreBreakdown: ScoreBreakdown;
}
```

**Display**:
- Total score (0-100 typical, up to 110 max) with percentage
- 5 score components with individual breakdowns:
  - Quality (0-25 pts): Rating + review count
  - Authenticity (0-20 pts): 100 - tourist trap score
  - Convenience (0-43 pts): Distance + route progression + hotel proximity
  - Timing (0-15 pts): Appropriate for meal time + open now
  - Curation (0-5 pts): Manual=5, cache=3, AI=0
- Note: Accessibility bonus (+2 pts for no reservation required) is included in total but not shown as separate component
- Each component shows:
  - Current points / max points
  - Explanation text
  - Progress bar
  - Percentage

**Animation**: Slide-up modal with fade-in overlay

### Museum Components

#### ExhibitCard

**File**: `components/ExhibitCard.tsx`

**Purpose**: Display museum exhibit in list view

**Features**:
- Title and description
- Category badge
- Thumbnail image
- Navigation to exhibit detail

#### ArtworkCard

**File**: `components/ArtworkCard.tsx`

**Purpose**: Display artwork in lists and galleries

**Features**:
- Artwork image
- Title, artist, year
- Floor and room location
- Estimated viewing time
- Tap to view details

#### TourCard

**File**: `components/TourCard.tsx`

**Purpose**: Display custom tour in list view

**Features**:
- Tour name
- Artwork count (e.g., "5 artworks")
- Estimated duration
- Completion status
- Navigation to tour detail

#### ZoomableMap / ZoomableMapWeb

**Files**: `components/ZoomableMap.tsx`, `components/ZoomableMapWeb.tsx`

**Purpose**: Interactive museum floor plans with pinch-to-zoom

**Features**:
- Pinch-to-zoom gestures
- Pan navigation
- Artwork markers
- Floor plan overlays
- Platform-specific implementations (native vs web)

#### SimpleMuseumFloorPlan

**File**: `components/SimpleMuseumFloorPlan.tsx`

**Purpose**: Simplified floor plan display without interactivity

**Features**:
- Static floor plan image
- Artwork markers
- Room labels
- Legend

#### CustomMuseumMap

**File**: `components/CustomMuseumMap.tsx`

**Purpose**: Custom museum map with artwork markers

**Features**:
- Interactive artwork markers
- Floor selection
- Tap markers to view artwork details
- Route overlays for tours

#### ArtworkMapMarker

**File**: `components/ArtworkMapMarker.tsx`

**Purpose**: Artwork location marker for floor plans

**Features**:
- Artwork thumbnail or icon
- Position indicator
- Tap to view details
- Visited/unvisited states

#### TourRouteList

**File**: `components/TourRouteList.tsx`

**Purpose**: Display optimized tour route as list

**Features**:
- Artwork order (1, 2, 3...)
- Floor information
- Cumulative time estimates
- Visited checkboxes
- Swipe to mark as visited

### General UI Components

#### CityCard

**File**: `components/CityCard.tsx`

**Purpose**: Display city in selection list

**Features**:
- City name and country
- Thumbnail image
- Description
- Navigation to city detail

#### DietaryPreferenceToggle

**File**: `components/DietaryPreferenceToggle.tsx`

**Purpose**: Toggle dietary preference on/off

**Features**:
- Preference label (e.g., "Vegetarian")
- Toggle switch
- Icon indicator
- Saved to AsyncStorage

#### MapWithMarkers

**File**: `components/MapWithMarkers.tsx`

**Purpose**: Generic map with custom markers

**Features**:
- Multiple marker support
- Marker clustering
- Custom marker icons
- Tap callbacks

#### EmptyState

**File**: `components/EmptyState.tsx`

**Purpose**: Generic empty state for no results, errors

**Props**:
```typescript
interface EmptyStateProps {
  icon?: string;          // Default: '🔍'
  title: string;
  message: string;
  actionLabel?: string;
  onActionPress?: () => void;
}
```

**Usage**: Used throughout app for empty lists, error states, no data scenarios

---

## Version History

**Version 1.5.1** (March 8, 2026) - Offline Resilience

**Changes**:
- **ADDED**: Stale cache fallback in recommendation engine — when Tier 3 AI generation fails (offline/network error), recovers from ANY existing cache (even expired or old scoring version) via `findAnyCacheForMeal()` in storageService
- **ADDED**: Return type for `getRestaurantRecommendations()` now includes `staleCacheWarning` and `source: 'stale_cache'`
- **ADDED**: Pinned cache system (`setPinnedCache`, `isPinned`) — protected entries that survive `clearExpiredCache()` cleanup, for "Download for Offline" functionality
- **ADDED**: OSRM route caching in `routePathGenerator.ts` — routes cached in AsyncStorage with 30-day TTL, stale cache fallback on OSRM failure
- **ADDED**: `getNextOpenTime()` in `utils/hoursChecker.ts` — returns human-readable "Opens at HH:MM today/tomorrow/DayName" for closed restaurants
- **ADDED**: `services/networkService.ts` — non-hook network status check for use in services (wraps `expo-network`)
- **MODIFIED**: `clearExpiredCache()` now reads entry before deleting to check for `__pinned` flag
- **Tests**: 33 new tests (8 stale cache, 7 pinned cache, 8 OSRM caching, 10 getNextOpenTime)
- **Files modified**: `services/storageService.ts`, `services/hybridRecommendationEngine.ts`, `utils/routePathGenerator.ts`, `utils/hoursChecker.ts`
- **Files created**: `services/networkService.ts`, `__tests__/services/offlineRecovery.test.ts`, `__tests__/services/cacheWarmer.test.ts`, `__tests__/utils/routePathCaching.test.ts`, `__tests__/utils/hoursCheckerNextOpen.test.ts`

**Version 1.5.0** (March 8, 2026) - Smart Meal Break Insertion + Breakfast Recommendations

**All changes made on March 8, 2026:**

*Meal Break Auto-Insertion:*
- **CREATED**: `utils/mealBreakInserter.ts` — client-side deterministic meal break insertion
  - Breakfast: 7:00–10:00 AM window, 45 min duration, placed just before first attraction
  - Lunch: 12:00–14:30 window, 60 min duration
  - Dinner: 19:00–22:00 window, 75 min duration
  - Skips if user already has a meal venue in that time range (keyword detection)
  - Placeholders: `isPlaceholder=true`, no coordinates, skip geocoding and travel indicators
- **MODIFIED**: `app/cities/[cityId]/itinerary.tsx` — wired `insertMealBreaks()` as Step 3.5 after time calculation
  - Import + call after `calculateSequentialTimes()`
  - Updated placeholder card rendering: meal emoji prefix, time + duration display
- **CHANGED**: AI prompt no longer inserts meal placeholders (moved to deterministic client-side logic)
  - `backend/server.js` rule 5: "Do NOT add meal breaks" — app handles it
  - If user explicitly mentions "lunch at Café X", AI extracts it as a normal attraction

*Breakfast Restaurant Recommendations:*
- **FIXED**: `utils/recommendationRanker.ts` `getServableMeals()` — added breakfast keyword detection
  - Restaurants with names/cuisines containing: breakfast, brunch, brasserie, morning, croissant, petit déjeuner, hotel/hôtel → eligible for breakfast
  - Fallback: when < 3 breakfast-specific restaurants found, includes nearby restaurants with timing penalty
  - Prevents empty or sparse breakfast section on restaurant recommendations screen

*Travel Time Display:*
- **ADDED**: Real travel time display between attractions (`itinerary.tsx`)
  - Shows walking (5km/h) or transit (>15 min walk threshold) with distance
  - Uses Haversine distance via `calculateDistance` from `routePathGenerator.ts`

*Infrastructure:*
- **FIXED**: `backend/.env` CORS — added `http://localhost:8082` and `http://192.168.68.59:8082` for Expo web testing

**Files changed:**
- `utils/mealBreakInserter.ts` (CREATED)
- `utils/recommendationRanker.ts` (MODIFIED — `getServableMeals`, breakfast fallback)
- `app/cities/[cityId]/itinerary.tsx` (MODIFIED — meal break insertion, placeholder rendering)
- `backend/server.js` (MODIFIED — AI prompt rules)
- `backend/.env` (MODIFIED — CORS origins)
- `ARCHITECTURE.md` (MODIFIED — documentation)

**Version 1.4.1** (March 8, 2026) - Breakfast Fallback + Google Places Hours Scripts

**Changes**:
- **IMPROVED**: Breakfast fallback threshold changed from `=== 0` to `< 3`
  - When fewer than 3 breakfast-appropriate places found after meal service filter, includes all nearby restaurants
  - Restaurants that don't normally serve breakfast still get timing penalty (no timing bonus)
  - Prevents empty/sparse breakfast results when all bakeries are closed (e.g., Sunday mornings)
- **ADDED**: `scripts/fetch-real-hours.js` — one-time script to fetch real opening hours from Google Places API via backend proxy
- **ADDED**: `scripts/apply-hours.js` — applies fetched hours to data files (dry-run preview + `--apply` mode)
- **Files modified**: `utils/recommendationRanker.ts`, `scripts/` (CREATED), `ARCHITECTURE.md`, `CLAUDE_CONTEXT.md`

**Version 1.4.0** (March 7, 2026) - Dinner Hotel-Return Fix + Meal Service Filter

**Changes**:
- **SCORING_VERSION**: Incremented from v4 -> v5 (invalidates old cached scores)
- **FIXED**: Dinner restaurants near hotel penalized instead of rewarded
  - **Bug**: Route is one-way (Hotel -> Last Attraction), so hotel is at progression=0
  - Dinner scoring required progression >= 0.66, giving hotel-area restaurants -15 penalty
  - **Fix**: Check hotel proximity (<500m) BEFORE zone penalty; give +5 bonus instead
  - Removed unreachable "end-of-day hotel proximity bonus" block (required progression >= 0.66 AND near hotel -- impossible since hotel is at progression=0)
- **ADDED**: Meal service filter based on restaurant type (`getServableMeals()`)
  - Bakeries/patisseries: breakfast + snack only
  - Gelateria: snack only
  - Cafes: breakfast + lunch + snack
  - Restaurants/trattorias/pizzerias: lunch + dinner
  - Prevents bakeries appearing in dinner recommendations, restaurants in breakfast
- **Files modified**: `utils/recommendationRanker.ts`, `ARCHITECTURE.md`

**Version 1.3.2** (March 7, 2026) - Geocoding & Backend Fixes

**Changes**:
- **FIXED**: Fuzzy matching threshold raised from 0.6 → 0.8 in `data/landmarks/paris.ts`
  - **Bug**: "Atlantis" (hotel name) fuzzy-matched to "Panthéon" (similarity 0.625 > 0.6 threshold)
  - **Bug**: "Seine River Cruise" fuzzy-matched to "Palace of Versailles" (similarity 0.75 > 0.6 threshold)
  - **Impact**: Hotel geocoded 1.1km from actual location, distorting the entire route and all restaurant recommendations
  - **Root cause**: The `similarity()` function counts individual character existence, not edit distance. "atlantis" shares 5/8 characters with "panthéon" (a,t,a,n,t). The 0.6 threshold was too permissive for this weak metric.
  - **Fix**: Threshold raised to 0.8, preventing false positives while still allowing substring matches (which score exactly 0.8)
- **FIXED**: Backend `.env` and `.env.local` IP addresses updated for current network (192.168.68.59)
  - **Bug**: `.env.local` overrides `.env` in Expo's load order, so fixing only `.env` had no effect
  - **Impact**: Mobile app could not reach backend server — all API calls (itinerary parsing, restaurant search) failed with "Aborted" error
- **ADDED**: OpenAI client timeout (45 seconds) in `backend/server.js`
  - Previously no timeout — OpenAI calls could hang indefinitely
- **ADDED**: Frontend fetch timeout (60 seconds) with AbortController in `services/itineraryParser.ts`
  - Previously used default React Native fetch timeout (~30 seconds)
- **ADDED**: Enhanced logging in backend `parse-itinerary` endpoint (text length, API call timing, response length)
- **ADDED**: Enhanced logging in frontend `itineraryParser.ts` (request timing, timeout details)

**Version 1.3.0** - Scoring Algorithm v4 - Walkability Prioritized

**Changes**:
- **SCORING_VERSION**: Incremented from v3 → v4 (invalidates old cached scores)
- **Weight Rebalance**: Shifted scoring to emphasize convenience (walkability)
  - Quality: 30 → 25 pts (-17%)
  - Authenticity: 25 → 20 pts (-20%)
  - Convenience: 33 → 43 pts (+30%, now 39% of total)
  - Timing: 15 pts (unchanged)
  - Curation: 5 pts (unchanged)
  - Accessibility: 2 pts (unchanged)
  - Total max: 110 pts (unchanged)
- **Hard Exclusion**: Restaurants >800m from route now completely excluded (not just scored 0)
- **Hotel Bonus Fix**: Hotel proximity bonus (+5 pts) now requires physical distance <500m from hotel
  - Previously awarded based on route position alone without distance check
  - Fixes bug where restaurant 22min walk from hotel could rank first for breakfast
- **Enhanced Logging**: Added detailed score breakdowns and ranking logs for debugging
- Updated ScoreBreakdownModal.tsx to show new max points
- Updated ARCHITECTURE.md to reflect v4 changes

**Version 1.3.1** (March 4, 2026) - Documentation Comprehensive Update

**Changes**:
- **CORRECTED**: Backend server DOES exist (`backend/server.js` - 150+ lines)
  - Express.js API proxy with authentication
  - Proxies Google Places, OpenAI, and Geocoding APIs
  - Can be bypassed (app supports direct API calls with EXPO_PUBLIC_ keys)
- **ADDED**: Museum & Exhibits System documentation (completely undocumented previously)
  - 20 artworks database (Musée d'Orsay) with floor plans
  - Interactive floor plans with zoomable maps
  - Tour builder with route optimization
  - Museum exhibits browsing
- **ADDED**: Missing type definitions (Artwork, Tour, Museum, Exhibit, Landmark)
- **ADDED**: Tourist trap detector documentation (landmark proximity analysis)
- **ADDED**: 11 undocumented components (ArtworkCard, ExhibitCard, TourCard, maps, etc.)
- **ADDED**: 3 undocumented services (errorLogger, dishesService, aiDataValidator)
- **ADDED**: 3 undocumented utilities (touristTrapDetector, scoreExplanations, routeOptimizer)
- **ADDED**: Landmarks system documentation (10 Paris landmarks)
- **ADDED**: Additional data files (landmarks, artworks, mock data)
- **CORRECTED**: Manual restaurant counts (Paris: 42, not 43; Total: 82, not 83)
- **CORRECTED**: Paris bakeries (12, not 14), patisseries (5, not 4)
- **UPDATED**: SCORING_VERSION references from v3 to v4 throughout
- **UPDATED**: Project structure to reflect actual file tree
- **UPDATED**: ScoreBreakdownModal max points (Quality: 25, Authenticity: 20, Convenience: 43)

**Version 1.2.0** (February 22, 2026) - Documentation Corrected (SUPERSEDED - incomplete)

**Changes** (Note: This version incorrectly claimed no backend exists):
- Rewrote ARCHITECTURE.md to match actual codebase as of February 22, 2026
- ~~Removed references to non-existent backend server~~ (WRONG - backend exists)
- ~~Corrected manual restaurant counts (Paris: 43)~~ (WRONG - Paris has 42)
- Updated Venice documentation to reflect intentional empty array for AI testing
- Corrected MAX_RESTAURANTS_PER_SEARCH discrepancy (config: 20, actual usage: 15)
- Added missing utils files: `routeCorridorSearch.ts`, `routingProfileDetector.ts`, `recommendationRanker.ts`
- Documented actual meal time values from both `mealTimeResolver.ts` and `mealTimeUtils.ts`
- Clarified cost figures based on actual code comments (~$0.16 per meal, not $0.09)
- Added detailed SCORING_VERSION formula from actual implementation
- Documented city walk time multiplier logic (Paris: 1.0x, Rome: 1.2x, Venice: 1.5x)
- Documented reservation urgency coverage (Paris: 15 restaurants, Venice: 3, Rome: 0)

**Version 1.1.0** (February 22, 2026) - Three Improvements

**Changes**:
- **IMPROVEMENT 1: Meal Time Awareness** - Added European meal time windows (breakfast 07:00-10:30, lunch 12:00-14:30, dinner 19:00-22:00) with urgency states
  - New file: `utils/mealTimeResolver.ts`
  - Modified: `services/hybridRecommendationEngine.ts`, `types/index.ts`
  - Impact: Time warnings when meal service closed

- **IMPROVEMENT 2: Reservation Urgency** - Added reservation requirement tracking for April peak season
  - Modified: `data/restaurants/paris.ts`, `data/restaurants/venice.ts`, `types/index.ts`
  - New scoring bonus: +2 points for no-reservation restaurants
  - Coverage: Paris (15 restaurants), Venice (3 restaurants)

- **IMPROVEMENT 3: Venice Walk Time Multiplier** - City-specific walk time adjustments derived from routing profile detour ratio
  - Modified: `utils/routingProfileDetector.ts`, `utils/recommendationRanker.ts`, `services/hybridRecommendationEngine.ts`
  - Impact: Accurate walk time estimates for Venice (1.5x), Rome (1.2x), Paris (1.0x)

- **SCORING_VERSION**: Incremented from v2 → v3 (invalidates old cached scores)

---

## Security Note

### API Key Exposure Risk

**File**: `config/api.ts` (line 10)

```typescript
GOOGLE_PLACES_API_KEY: process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY || 'backend-secured',
```

**CRITICAL SECURITY ISSUE**:

The `EXPO_PUBLIC_` prefix causes the API key to be embedded in the compiled app bundle. This means:

1. **Exposure**: Anyone who downloads the app can extract the API key by decompiling the JavaScript bundle
2. **Risk**: Unauthorized API usage, quota exhaustion, unexpected charges
3. **Recommendation**: Move API calls to a secure backend server that stores the key securely

**Current Mitigation**:
- Set API key restrictions in Google Cloud Console (limit by app package name, IP address)
- Monitor API usage for anomalies
- Consider implementing usage quotas

**Proper Solution** (partially implemented):
- ✅ Backend proxy server exists (`backend/server.js` - Express.js)
- ✅ API key authentication middleware (`X-API-Key` header)
- ✅ Proxies Google Places, OpenAI, and Geocoding APIs
- ✅ Backend validates requests
- ⚠️ App can still bypass backend using `EXPO_PUBLIC_` keys (less secure mode)

**Current Architecture**:
```
Option 1 (Secure - backend mode):
  App → backend/server.js → External APIs
  - API keys stored in backend/.env
  - Authentication via X-API-Key header
  - Rate limiting on backend

Option 2 (Less Secure - direct mode):
  App → External APIs directly
  - API keys in app's .env (EXPO_PUBLIC_ prefix)
  - Keys embedded in app bundle
  - No backend required for simple setup
```

**Backend Endpoints** (`backend/server.js`):
- `POST /api/ai/analyze-review` - Proxy OpenAI review analysis
- `POST /api/ai/parse-itinerary` - Proxy OpenAI itinerary parsing
- `POST /api/places/search` - Proxy Google Places search
- `GET /api/places/details/:placeId` - Proxy Google Places details
- `GET /api/places/photo/:photoRef` - Proxy Google Places photos
- `POST /api/geocoding/lookup` - Proxy Google Geocoding
- `GET /health` - Health check (public, no auth)

**Backward Compatibility Note**:
The fallback value `'backend-secured'` in `config/api.ts` triggers backend mode when `EXPO_PUBLIC_GOOGLE_PLACES_API_KEY` is not set. The app detects this and routes requests through `config/backend.ts` endpoints instead.

---

**Last Updated**: March 4, 2026

**Contributors**:
- Original Developer
- Claude Sonnet 4.5 (Architecture documentation corrections v1.3.1, v1.2.0, v1.1.0 improvements)
