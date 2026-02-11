/**
 * Venice Restaurant Curation
 *
 * Manually curated restaurants for Venice with signature dishes,
 * local tips, and coordinates.
 *
 * Target: 20-40 establishments covering:
 * - Bacari (Venetian wine bars with cicchetti)
 * - Seafood restaurants
 * - Traditional Venetian cuisine
 * - Gelaterias
 *
 * Structure:
 * - veniceSignatureDishes: What each place is famous for
 * - veniceLocalTips: Practical advice (reservations, timing, ordering)
 * - veniceRestaurantMetadata: Full details (coordinates, ratings, etc.)
 */

import { EnhancedRestaurant } from '../../types';

// ============================================================================
// SIGNATURE DISHES
// ============================================================================

export const veniceSignatureDishes: Record<string, {
  name: string;
  price: string;
  description?: string;
}> = {
  // === BACARI (WINE BARS) ===
  'venice-1': {
    name: 'Cicchetti Platter',
    price: '€12',
    description: 'Venetian small plates with wine'
  },

  'venice-2': {
    name: 'Baccalà Mantecato',
    price: '€4',
    description: 'Creamed salt cod on bread'
  },

  'venice-3': {
    name: 'Sarde in Saor',
    price: '€5',
    description: 'Sweet and sour sardines, traditional Venetian'
  },

  // Add more as you research...
  // 'venice-4': { ... }
};

// ============================================================================
// LOCAL TIPS
// ============================================================================

export const veniceLocalTips: Record<string, string> = {
  'venice-1': 'Standing room only. Arrive early evening (6-7pm) before dinner rush.',

  'venice-2': 'Cash only. Order at bar, eat standing. Traditional Venetian way.',

  'venice-3': 'Reservations essential for dinner. Walk-ins ok for lunch.',

  // Add more as you research...
  // 'venice-4': '...'
};

// ============================================================================
// RESTAURANT METADATA
// ============================================================================

export const veniceRestaurantMetadata: Record<string, {
  name: string;
  address: string;
  coordinates: { latitude: number; longitude: number };
  neighborhood: string;
  type: 'bacaro' | 'restaurant' | 'trattoria' | 'gelateria' | 'osteria';
  cuisineTypes: string[];
  rating: number;
  reviewCount: number;
}> = {
  'venice-1': {
    name: 'All\'Arco',
    address: 'San Polo, 436, 30125 Venezia',
    coordinates: { latitude: 45.4380, longitude: 12.3358 },
    neighborhood: 'San Polo (Rialto)',
    type: 'bacaro',
    cuisineTypes: ['Venetian', 'Wine Bar', 'Cicchetti'],
    rating: 4.6,
    reviewCount: 2100
  },

  'venice-2': {
    name: 'Cantina Do Spade',
    address: 'San Polo, 860, 30125 Venezia',
    coordinates: { latitude: 45.4382, longitude: 12.3345 },
    neighborhood: 'San Polo (Rialto)',
    type: 'bacaro',
    cuisineTypes: ['Venetian', 'Wine Bar', 'Cicchetti'],
    rating: 4.3,
    reviewCount: 3800
  },

  'venice-3': {
    name: 'Osteria alle Testiere',
    address: 'Calle del Mondo Novo, 5801, 30122 Venezia',
    coordinates: { latitude: 45.4359, longitude: 12.3448 },
    neighborhood: 'Castello',
    type: 'osteria',
    cuisineTypes: ['Venetian', 'Seafood'],
    rating: 4.7,
    reviewCount: 1900
  },

  // Add more as you research...
  // 'venice-4': { ... }
};

// ============================================================================
// ASSEMBLED ENHANCED RESTAURANTS
// ============================================================================

/**
 * TESTING: Venice removed from manual curation
 *
 * Returns empty array to force AI generation (Tier 3).
 * This allows testing of the full 3-tier hybrid system:
 *
 * TEST SCENARIO:
 * 1. Create Venice itinerary in app
 * 2. Tier 1 (Manual): getVeniceRestaurants() returns [] - SKIP
 * 3. Tier 2 (Cache): No cache exists on first run - SKIP
 * 4. Tier 3 (AI): Triggers AI generation
 *    - Google Places API searches restaurants along route
 *    - Fetches reviews (top 20 restaurants)
 *    - OpenAI extracts signature dishes, tips, tourist scores
 *    - Cost: ~$0.50-1.00
 *    - Time: 30-60 seconds
 *    - Results cached for 7 days
 *
 * SECOND USER TEST:
 * 1. Create similar Venice itinerary
 * 2. Tier 1: Still returns [] - SKIP
 * 3. Tier 2: Cache HIT (from first user) - USE CACHED DATA
 * 4. Cost: $0, Time: Instant
 */
export function getVeniceRestaurants(): EnhancedRestaurant[] {
  // Return empty array to force AI generation for testing
  return [];
}

// ============================================================================
// RESEARCH TEMPLATE
// ============================================================================

/**
 * Use this template when researching each restaurant:
 *
 * 1. BASIC INFO
 *    - Name
 *    - Address (get from Google Maps)
 *    - Coordinates (lat/long from Google Maps)
 *    - Neighborhood (San Marco, San Polo, Dorsoduro, Castello, Cannaregio)
 *    - Type (bacaro, osteria, trattoria, restaurant, gelateria)
 *
 * 2. SIGNATURE DISH
 *    - What are they famous for?
 *    - Price (get from menu or reviews)
 *    - Brief description
 *
 * 3. LOCAL TIP
 *    - Reservation strategy (many bacari don't take reservations)
 *    - Standing vs sitting (bacari tradition is standing at bar)
 *    - Best time to visit
 *    - Payment method (many still cash only)
 *    - Cicchetti etiquette (order multiple small plates)
 *
 * 4. VALIDATION
 *    - Rating: 4.0+ preferred
 *    - Review count: 500+ preferred
 *    - Check Google Maps, TripAdvisor, Reddit r/venice
 *    - Avoid obvious tourist traps near San Marco
 *
 * 5. TOURIST TRAP SCORE (manual assessment)
 *    - 0-30: Authentic local spot (bacari, away from San Marco)
 *    - 31-50: Popular but good
 *    - 51-70: Tourist-friendly but acceptable
 *    - 71-100: Avoid (tourist trap, especially around San Marco)
 */

// ============================================================================
// VENICE NEIGHBORHOOD GUIDE
// ============================================================================

/**
 * Key neighborhoods for restaurant research:
 *
 * 1. San Polo (Rialto Market area) - BEST for bacari
 *    - All'Arco
 *    - Cantina Do Spade
 *    - Cantina Do Mori (oldest bacaro)
 *
 * 2. Dorsoduro - Artsy, less touristy
 *    - Osteria ai 4 Feri
 *    - Cantinone Già Schiavi
 *    - Al Vecio Marangon
 *
 * 3. Castello - Residential, authentic
 *    - Osteria alle Testiere
 *    - Corte Sconta
 *    - Trattoria Dai Tosi
 *
 * 4. Cannaregio - Local neighborhood
 *    - Dalla Marisa (home cooking, set menu)
 *    - Vino Vero
 *    - Osteria al Timon
 *
 * 5. San Marco - AVOID for meals (tourist traps)
 *    - Only exception: historic cafes for coffee/aperitivo
 *    - Caffè Florian (expensive but historic)
 *
 * 6. Giudecca - Off main island, authentic
 *    - I Figli delle Stelle
 *    - Ristorante Altanella
 */

// ============================================================================
// VENICE SPECIALTY FOODS TO COVER
// ============================================================================

/**
 * Try to include variety across these Venetian specialties:
 *
 * CICCHETTI (Small plates, Venetian tapas):
 * - Baccalà mantecato (creamed salt cod)
 * - Sarde in saor (sweet/sour sardines)
 * - Polpette (meatballs)
 * - Crostini with toppings
 *
 * SEAFOOD (Venice specialty):
 * - Spaghetti alle vongole (clams)
 * - Risotto di pesce (seafood risotto)
 * - Moeche (soft-shell crab, seasonal)
 * - Fritto misto (fried seafood)
 *
 * PASTA/RISOTTO:
 * - Bigoli in salsa (thick pasta with anchovy sauce)
 * - Risotto al nero di seppia (squid ink risotto)
 * - Spaghetti alle vongole
 *
 * LIVER:
 * - Fegato alla veneziana (liver with onions)
 *
 * WINE:
 * - Prosecco (local sparkling)
 * - Soave (white wine)
 * - Valpolicella (red wine)
 * - Spritz (aperitivo)
 *
 * SWEETS:
 * - Fritole (carnival pastry)
 * - Baicoli (thin cookies)
 * - Gelato (artisan gelaterias)
 */

// ============================================================================
// FAMOUS VENICE RESTAURANTS TO RESEARCH
// ============================================================================

/**
 * Starter list (verify these are good before adding):
 *
 * BACARI (Wine bars with cicchetti):
 * - All'Arco (Rialto)
 * - Cantina Do Spade (Rialto)
 * - Cantina Do Mori (oldest bacaro, 1462)
 * - Cantinone Già Schiavi (Dorsoduro)
 * - Osteria ai 4 Feri (Dorsoduro)
 *
 * SEAFOOD RESTAURANTS:
 * - Osteria alle Testiere (Castello) - reservation essential
 * - Corte Sconta (Castello)
 * - Trattoria Antiche Carampane (San Polo)
 * - Al Covo (Castello)
 *
 * TRADITIONAL VENETIAN:
 * - Dalla Marisa (Cannaregio) - set menu, no choice
 * - Trattoria Dai Tosi (Castello)
 * - Al Vecio Marangon (Dorsoduro)
 * - Osteria al Timon (Cannaregio)
 *
 * PIZZA (less common in Venice):
 * - Antico Forno (decent option if needed)
 *
 * GELATO:
 * - Suso Gelatoteca (artisan, Dorsoduro)
 * - Gelateria Nico (Zattere waterfront)
 * - Alaska Gelateria
 *
 * MARKETS (for cicchetti/street food):
 * - Rialto Market (morning only)
 * - Bar all'Orologio (market bar)
 */

// ============================================================================
// VENICE-SPECIFIC WARNINGS
// ============================================================================

/**
 * IMPORTANT: Venice has unique challenges:
 *
 * 1. TOURIST TRAPS
 *    - Anywhere with photos on menu = avoid
 *    - Restaurants with touts outside = avoid
 *    - San Marco restaurants = mostly tourist traps
 *    - "Menu turistico" = avoid
 *
 * 2. PRICING
 *    - Coperto (cover charge): €2-4 per person is normal
 *    - Servizio (service charge): 10-15% if not included
 *    - Sitting tax in San Marco: avoid, very expensive
 *
 * 3. BACARI ETIQUETTE
 *    - Traditionally standing at bar
 *    - Order cicchetti in multiples of 2-3
 *    - Pay as you go or at end
 *    - Spritz costs €3-5 at bacari, €10+ at San Marco
 *
 * 4. RESERVATIONS
 *    - High-end: book 1-2 months ahead
 *    - Mid-range: book 1 week ahead
 *    - Bacari: usually no reservations (first-come)
 *
 * 5. SEASONAL
 *    - Moeche (soft-shell crab): April-May, October-November only
 *    - Fritole: Carnival season (Feb-March) only
 *    - Some places close in winter or August
 */

// ============================================================================
// AUTHENTIC VS TOURIST TRAP INDICATORS
// ============================================================================

/**
 * AUTHENTIC SIGNS (0-30 tourist trap score):
 * ✅ Menu in Italian only (or Italian + English)
 * ✅ Handwritten daily specials
 * ✅ Locals eating/drinking there
 * ✅ Away from San Marco
 * ✅ Simple decor
 * ✅ No photos on menu
 * ✅ Reasonable prices (€12-20 for pasta)
 *
 * TOURIST TRAP SIGNS (71-100 tourist trap score):
 * ❌ Photos on laminated menu
 * ❌ "Menu turistico" for €15-20
 * ❌ Staff recruiting outside ("Come! Special deal!")
 * ❌ Located on main route to San Marco
 * ❌ Pasta €25+, coperto €5+
 * ❌ Menu in 5+ languages with flags
 * ❌ "Typical Venetian" or "Traditional" in English
 */
