# CultureGuide — Claude Code Quick Context

## MANDATORY WORKFLOW (read this every session)
1. `npx jest` before any change — show full output
2. Write tests first, implement second
3. `npx jest` after changes — green = done, red = not done
4. **After every implementation change**: spawn the `verify` agent (`.claude/agents/verify.md`) before reporting completion
   - Hook auto-runs tests on every edit (`--bail --silent`)
   - Verify agent does the full check: tests, `(as any)` casts, SCORING_VERSION, log format
   - Do NOT skip the verify agent — even for "small" changes

## CURRENT STATE
- SCORING_VERSION: 6
- Max total score: 110 pts
- Test suite: npx jest (all must pass before starting work)
- Last updated: March 14, 2026

## RECENT CHANGES (update after every session)
- v6: Breakfast directional zone — breakfast scoring now uses hotel distance + direction toward first attraction instead of route point index. Fixes bug where restaurants opposite the direction of travel could rank above closer on-the-way restaurants. Constants: ≤600m+onTheWay=+5, ≤1000m+onTheWay=+3, else=-15. 200m backtrack tolerance. ScoreBreakdown now includes distanceScore, progressionScore, hotelBonus. 10 new directional zone tests.
- v5: Breakfast type fix — `type` field was dropped during manual data conversion, causing getServableMeals() to never identify bakeries/patisseries. Fixed in types/index.ts, data/restaurants/{paris,rome,venice}.ts, utils/recommendationRanker.ts. 10 regression tests added.
- v5: Verify agent + post-edit hook — .claude/agents/verify.md runs 4 checks (tests, as any, SCORING_VERSION, log format). Hook in settings.local.json auto-runs jest on every edit.
- v5.1: Offline Resilience — stale cache fallback, pinned cache, OSRM route caching, getNextOpenTime, networkService
- v5.1: storageService.findAnyCacheForMeal() — recovers ANY cache for city+meal when Tier 3 fails (even expired/old version)
- v5.1: setPinnedCache/isPinned — "Download for Offline" protected entries survive clearExpiredCache()
- v5.1: OSRM routes now cached 30 days in AsyncStorage with stale fallback on failure
- v5.1: getNextOpenTime() in hoursChecker.ts — "Opens at HH:MM today/tomorrow/DayName"
- v5.1: services/networkService.ts — non-hook expo-network check for services
- v5: Breakfast fallback improved — when < 3 breakfast-appropriate places found, includes nearby restaurants (timing penalty applies)
- v5: Added scripts/fetch-real-hours.js to fetch real opening hours from Google Places API
- v5: Added scripts/apply-hours.js to apply fetched hours to data files
- weeklyHours in data files currently uses STANDARD_HOURS templates (guessed); run fetch-real-hours.js to get real Google Places hours
- SCORING_VERSION bumped v4 → v5 (dinner hotel-return bonus, meal service filter)
- v5: Dinner near-hotel restaurants get +5 instead of -15 (progression < 0.50, distance < 500m)
- v5: Meal service filter — bakeries/patisseries for breakfast/snack only, gelaterias for snack only, cafes for breakfast/lunch/snack, restaurants default to lunch/dinner
- Venice curated data added: 15 restaurants (4 bacari, 4 osterie, 4 trattorias, 1 bakery, 2 gelaterias) with weeklyHours
- All 4 frontend services now use backend proxy (restaurantApiService, geocodingService, aiReviewAnalyzer, itineraryParser)
- API key authentication added to backend (X-API-Key header)
- Previous: v3 → v4 weight rebalance (convenience 33→43, quality 30→25, authenticity 25→20)
- Previous: Hard exclusion for 0 convenience, hotel bonus <500m distance check

## ARCHITECTURE SUMMARY
React Native (Expo SDK 54 + TypeScript) travel app.
Express.js backend proxy at localhost:3000 (secures OpenAI + Google Places API keys).
Three-tier recommendations: Manual → Cache → AI generation.
OSRM walking routes with straight-line fallback.
Corridor-based restaurant search (not radius-based).
City walk multiplier: Venice=1.5x, Rome=1.2x, Paris=1.0x.

## KEY FILES TO KNOW
utils/recommendationRanker.ts    → scoring engine, SCORING_VERSION lives here
services/hybridRecommendationEngine.ts → three-tier logic, error recovery
services/storageService.ts       → all AsyncStorage access + cleanup
utils/routePathGenerator.ts      → OSRM + straight-line fallback + route caching
utils/hoursChecker.ts            → isRestaurantOpen + getNextOpenTime
services/networkService.ts       → non-hook network status for services
utils/routeCorridorSearch.ts     → bounding box + proximity filter
utils/routingProfileDetector.ts  → auto-detect city walk multiplier
utils/mealTimeResolver.ts        → European meal windows
services/aiDataValidator.ts      → Venice AI output validation
backend/server.js                → Express.js API proxy (OpenAI + Google Places)
config/backend.ts                → backend URL + API endpoints config

## SCORING WEIGHTS (SCORING_VERSION 6)
quality:       0-25 pts  (rating + review count)
authenticity:  0-20 pts  (100 - touristTrapScore)
convenience:   0-43 pts  (distance + progression + hotel bonus)
timing:        0-15 pts  (meal time + open now)
curation:      0-5 pts   (manual=5, cache=3, ai=0)
accessibility: 0-2 pts   (no reservation = +2)
TOTAL MAX:     110 pts

## CONVENIENCE DISTANCE BREAKPOINTS
< 100m → 43 pts
< 200m → 38 pts
< 400m → 32 pts
< 600m → 21 pts
< 800m → 10 pts
> 800m →  0 pts (EXCLUDED — returns null)

## MEAL ZONES
breakfast (v6): hotel distance + direction check
  ≤600m AND on-the-way → +5
  ≤1000m AND on-the-way → +3
  too far OR wrong direction → -15
  fallback (no hotel): 0-33% route progression
  direction tolerance: 200m backtrack allowed
lunch:    33-66% of route   (wrong zone = -15 pts)
dinner:   66-100% of route  (wrong zone = -15 pts)
  v5 exception: dinner near hotel (<500m, progression <0.50) gets +5 instead of -15

## CACHE KEYS
AI recs:     @culture_guide:ai_cache:${cityId}:${routeHash}:${mealType}:v${SCORING_VERSION}
Restaurants: @culture_guide:restaurant_cache:${cityId}
Itineraries: itinerary_${date}_${cityId}
Dietary:     dietary_preferences
Routing:     routing_profile_${cityId}_v1

## PERMANENT KEYS (NEVER DELETE)
dietary_preferences
itinerary_*
routing_profile_*

## KNOWN BUGS FIXED (regression tests protect these)
- 22-minute walk bug: hotel bonus fired on route position not distance
  → Fixed: bonus now requires <500m physical distance from hotel
- Meal zone bug: reduced bonus instead of penalty for wrong zone
  → Fixed: wrong zone = -15 pts hard penalty
- Multiple breakfast locations: search radius too broad
  → Fixed: corridor-based search + proximity filter
- Lunch hardcoded for all meals in AI generation
  → Fixed: separate per-meal AI generation pass
- Breakfast empty results when all bakeries closed on a day
  → Fixed: fallback includes restaurants when < 3 breakfast-appropriate places found
- Breakfast restaurants never appeared: `type` field dropped during manual data conversion
  → Fixed: type added to Restaurant interface, included in getParisRestaurants/getRomeRestaurants/getVeniceRestaurants, getServableMeals() updated with null safety
- Breakfast not closest to hotel: route progression used point INDEX not physical distance
  → Fixed (v6): breakfast uses hotel distance + direction toward first attraction, not route point index

## WHAT NOT TO TEST (requires real APIs or device)
Google Places, OpenAI, OSRM, AsyncStorage, Location, UI rendering

## ENVIRONMENT VARIABLES REQUIRED
### Frontend (.env.local)
EXPO_PUBLIC_BACKEND_URL=http://localhost:3000
EXPO_PUBLIC_API_KEY=

### Backend (backend/.env)
OPENAI_API_KEY=
GOOGLE_PLACES_API_KEY=
API_KEY=
PORT=3000
