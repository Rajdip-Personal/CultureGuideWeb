# Restaurant Selection Algorithm

## Overview

The CultureGuide restaurant recommendation system uses a **route-aware, meal-specific algorithm** that optimizes recommendations based on:

1. **Route Progression** (0-100%) - Where you are on your walking route
2. **Meal Type** (breakfast/lunch/dinner) - What time of day you're eating
3. **Hotel Location** - Where you start and potentially end your day
4. **Restaurant Quality** - Rating, authenticity, tourist trap analysis

This document explains how the system selects restaurants for your itinerary.

---

## Step-by-Step Process

### 1. Route Path Generation

**Input**: Your itinerary with hotel and attractions

```
Hotel: Hôtel Atlantis Saint-Germain-Des-Prés
├─ The Louvre
├─ Musée de l'Orangerie
├─ Arc de Triomphe
├─ Seine River Cruise
└─ Eiffel Tower
```

**Processing** ([utils/routePathGenerator.ts](museum guide/CultureGuide/utils/routePathGenerator.ts)):

1. Hotel is prepended as route start point: `sorted = [hotel, ...attractions]`
2. OSRM routing service calculates optimal walking path between all points
3. Returns 600-1000 waypoint coordinates along the entire route

**Output**: A continuous path from `hotel → attraction₁ → attraction₂ → ... → attractionₙ`

---

### 2. Restaurant Discovery

**For Each Meal** (breakfast, lunch, dinner processed separately):

#### Step A: Define Search Corridor

**Location**: [services/hybridRecommendationEngine.ts](museum guide/CultureGuide/services/hybridRecommendationEngine.ts#L181-L202)

- Calculates a "corridor" buffer around the entire route path
- **Corridor Width**: Dynamically calculated based on route density
  - Dense urban routes: ~250 meters
  - Spread-out routes: ~500 meters
- Uses Google Places API to find ALL restaurants within this corridor

#### Step B: Filter for Quality

**Minimum Requirements**:
- ⭐ Rating: ≥ 4.2 stars
- 📝 Reviews: ≥ 100 reviews
- ⏰ Open during meal time

**Result**: Typically discovers 20-40 restaurants along the entire route

---

### 3. Route Progression Scoring

**Key Concept**: Each restaurant gets a "progression score" based on **where it sits on your route**.

#### Progression Calculation

**Location**: [utils/recommendationRanker.ts](museum guide/CultureGuide/utils/recommendationRanker.ts#L192-L256)

```typescript
// For each restaurant, find nearest point on your route
const nearest = findNearestPointOnRoute(restaurant.coordinates, routePath);

// Calculate how far along route this point is
// 0.0 = start of route (hotel)
// 1.0 = end of route (last attraction)
const progression = nearest.point.cumulativeDistance / routePath.totalDistance;
```

**Example Progressions Along Your Route**:
```
🏨 Hotel (start)          → progression = 0.00  (0%)
📍 Near Louvre            → progression = 0.15  (15%)
📍 Near Orangerie         → progression = 0.30  (30%)
📍 Mid-route              → progression = 0.50  (50%)
📍 Near Arc de Triomphe   → progression = 0.65  (65%)
📍 Near Eiffel Tower      → progression = 0.85  (85%)
```

#### Meal-Specific Zones

The system divides your route into three zones optimized for different meals:

| Meal      | Optimized Zone | Reasoning                                    |
|-----------|----------------|----------------------------------------------|
| Breakfast | 0-33% of route | Near start (where you wake up at hotel)      |
| Lunch     | 33-66% of route| Mid-route (during active sightseeing)        |
| Dinner    | 66-100% of route| Near end (end of day, potentially near hotel)|

#### Scoring Algorithm

```typescript
// Base progression score
if (mealType === 'breakfast' && progression <= 0.33) {
  progressionScore = 5;  // ✅ Good fit - near start
} else if (mealType === 'lunch' && progression >= 0.33 && progression <= 0.66) {
  progressionScore = 5;  // ✅ Good fit - mid route
} else if (mealType === 'dinner' && progression >= 0.66) {
  progressionScore = 5;  // ✅ Good fit - end route
} else {
  progressionScore = -10; // ❌ Wrong zone - penalty
}

// Hotel proximity bonus (NEW FEATURE)
if (mealType === 'breakfast' || mealType === 'dinner') {
  if (nearest.point.attractionId === 'hotel-start') {
    progressionScore += 5; // Extra bonus for being near hotel
  }
}

// Dinner bonus: Near hotel at end of day
if (mealType === 'dinner' && progression >= 0.66) {
  const distanceToHotel = calculateDistance(restaurant, hotelLocation);
  if (distanceToHotel < 500) {
    progressionScore += 3; // Bonus for convenient return to hotel
  }
}
```

**Key Insight**: A breakfast restaurant at the Louvre (progression = 15%) would score **-10 points** (wrong zone penalty), while a breakfast restaurant near the hotel (progression = 5%) would score **+10 points** (5 zone + 5 hotel bonus).

---

### 4. Quality Scoring

**Location**: [utils/recommendationRanker.ts](museum guide/CultureGuide/utils/recommendationRanker.ts#L25-L190)

#### 1. Quality Score (0-35 points)

```typescript
// Rating component (max 14 points)
ratingScore = (rating - 4.2) * 17.5
// Example: 5.0★ restaurant = (5.0 - 4.2) * 17.5 = 14 points
// Example: 4.5★ restaurant = (4.5 - 4.2) * 17.5 = 5.25 points

// Review count component
// More reviews = higher confidence in quality
reviewScore = logarithmicScaling(reviewCount)

// Price level component
// Moderate price levels slightly preferred
priceScore = moderateWeighting(priceLevel)
```

#### 2. Authenticity Score (0-30 points)

```typescript
// Tourist trap analysis
// Penalizes restaurants with tourist trap indicators
touristTrapPenalty = -analysis.score * 0.3

// Cuisine authenticity
// Rewards authentic local cuisine
authenticityBonus = isFrenchCuisine ? 8 : 0

// Neighborhood characteristics
// Considers if restaurant is in authentic vs tourist area
locationScore = neighborhoodAnalysis(coordinates)
```

**Tourist Trap Indicators**:
- Located directly on major tourist squares
- Menu in 10+ languages
- Photo menus targeting tourists
- Aggressive street marketing
- Generic "international" cuisine in tourist zones

#### 3. Convenience Score (0-30 points)

```typescript
// Walk time from route
walkTimeScore = 10 - (walkTimeMinutes * 0.5)
// < 2 min walk = 10 points
// 5 min walk = 7.5 points
// 10 min walk = 5 points

// Progression score (described above)
progressionScore = calculateProgressionScore(...)

// Hotel proximity bonus (breakfast/dinner only)
hotelBonus = isNearHotel ? 5 : 0
```

#### 4. Manual Curation Bonus (0-5 points)

- Restaurants hand-picked by local curators get +5 points
- Helps surface hidden gems that might not rank high algorithmically

#### Total Score Calculation

```typescript
totalScore = qualityScore      // 0-35 points
           + authenticityScore // 0-30 points
           + convenienceScore  // 0-30 points
           + curationBonus     // 0-5 points
           // Range: 0-100 points
```

---

### 5. Final Selection

**For Each Meal**:

1. **Score All Candidates**: Every restaurant in the corridor is scored using the algorithm above
2. **Sort by Score**: Restaurants sorted from highest to lowest total score
3. **Select Top N**:
   - Breakfast: Top 3 restaurants
   - Lunch: Top 5 restaurants
   - Dinner: Top 5 restaurants
4. **Cross-Meal Deduplication**: Same restaurant cannot appear in multiple meals

---

## Real-World Example

### Your Paris Itinerary

```
Hotel: Hôtel Atlantis Saint-Germain-Des-Prés (4 Rue du Vieux Colombier, 75006 Paris)
First Destination: The Louvre (1st arrondissement)
Distance: Hotel → Louvre = ~1.4-1.6 km walking
```

### What Happened

#### 1. Route Generation
- System prepends hotel as route start: `[Hotel, Louvre, Orangerie, Arc, Seine, Eiffel]`
- OSRM generates 805-point walking path starting from hotel

#### 2. Breakfast Discovery
- System finds 30+ restaurants along entire route
- Searches in 250-500m corridor around path

#### 3. Breakfast Scoring

**Candidate A: Restaurant near Louvre**
```typescript
Location: Near Louvre Museum (Progression: 15%)
Scoring:
  Quality Score:      +18  (4.6★, 500 reviews)
  Authenticity Score: +22  (French bistro, authentic area)
  Convenience Score:  -10  (Wrong zone penalty for breakfast!)
  ─────────────────────────
  Total Score:        30 points
```

**Candidate B: Restaurant near Hotel (WINNER)**
```typescript
Location: 47 Rue de la Montagne Sainte-Geneviève (Progression: 5%)
Scoring:
  Quality Score:      +20  (4.7★, 350 reviews)
  Authenticity Score: +24  (French bistro, Latin Quarter)
  Convenience Score:  +15  (+5 good zone, +5 hotel bonus, +5 walk time)
  ─────────────────────────
  Total Score:        59 points ✅ WINNER
```

#### 4. The Apparent Paradox

**Why breakfast is "far" from Louvre**:
- ✅ System optimized breakfast for **hotel location** (where you wake up)
- ✅ Breakfast restaurant is near hotel (~600-800m from hotel)
- ❌ Your first destination (Louvre) is **far from your hotel** (~1.4-1.6 km)
- Result: Breakfast → Hotel (short) → Louvre (longer walk)

**Distance Breakdown**:
```
🏨 Hotel (Saint-Germain)
    ↓ ~600-800m (7-10 min walk)
☕ Breakfast Restaurant (Latin Quarter)
    ↓ ~600-800m (7-10 min walk back to hotel area)
🏨 Hotel area
    ↓ ~1.4-1.6 km (18-22 min walk)
🏛️ Louvre Museum
```

**Alternative (if system optimized for Louvre instead of hotel)**:
```
🏨 Hotel
    ↓ ~1.4-1.6 km (18-22 min walk - BEFORE coffee!)
☕ Breakfast near Louvre
    ↓ ~200m (2 min walk)
🏛️ Louvre Museum
```

**Why the current approach is better**:
- You're having breakfast immediately after waking up (near hotel)
- You don't need to walk 20+ minutes before your first meal
- The long walk to Louvre happens after you're fed and energized

---

## Visual Route Example

```
Your Route (Saint-Germain → Right Bank):
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🏨 Hotel (Saint-Germain, Left Bank)                    [Progression: 0%]
   └─ ☕ BREAKFAST: Latin Quarter                      [Score: 59]
      Distance: ~600-800m walk from hotel
      Reasoning: Near where you wake up

          ↓ ~1.4-1.6 km walk north across Seine

🏛️ Louvre Museum (Right Bank)                          [Progression: 15%]
   └─ ⚠️ Breakfast here would score 30 points
      (Wrong zone penalty: -10 points)

🎨 Musée de l'Orangerie                                [Progression: 30%]

          ↓ Mid-route sightseeing

⛲ Arc de Triomphe                                      [Progression: 50%]
   └─ 🍽️ LUNCH: Champs-Élysées area                   [Score: 68]
      Reasoning: Mid-day, mid-route

🚢 Seine River Cruise                                   [Progression: 70%]

🗼 Eiffel Tower                                         [Progression: 90%]
   └─ 🌙 DINNER: Trocadéro area                        [Score: 72]
      Reasoning: End of day, near final attractions
```

---

## Configuration Parameters

### Meal Zones

**Location**: [utils/recommendationRanker.ts](museum guide/CultureGuide/utils/recommendationRanker.ts)

| Parameter              | Value       | Reasoning                                |
|------------------------|-------------|------------------------------------------|
| Breakfast zone         | 0-33%       | Start of day, near hotel                 |
| Lunch zone             | 33-66%      | Mid-day exploration                      |
| Dinner zone            | 66-100%     | End of day                               |
| Hotel proximity bonus  | +5 points   | Breakfast/dinner near accommodation      |
| Wrong zone penalty     | -10 points  | Discourages meals in wrong route section |
| Max walk from route    | 500 meters  | Keeps recommendations convenient         |

### Meal Count

**Location**: [services/hybridRecommendationEngine.ts](museum guide/CultureGuide/services/hybridRecommendationEngine.ts)

| Meal      | Count | Reasoning                           |
|-----------|-------|-------------------------------------|
| Breakfast | 3     | Smaller selection, specific needs   |
| Lunch     | 5     | More variety, flexible timing       |
| Dinner    | 5     | More variety, important meal        |

### Quality Thresholds

**Location**: [services/hybridRecommendationEngine.ts](museum guide/CultureGuide/services/hybridRecommendationEngine.ts)

| Parameter        | Value      | Reasoning                         |
|------------------|------------|-----------------------------------|
| Minimum rating   | 4.2 stars  | Ensures quality baseline          |
| Minimum reviews  | 100        | Ensures rating reliability        |
| Corridor width   | 250-500m   | Balance between variety and convenience |
| Cache duration   | 7 days     | Performance vs freshness tradeoff |

---

## Why This Design?

### Problem Solved

**Before**: All meals got restaurants from the lunch zone (33-66%), causing clustering in one area.

**Root Cause**: AI generation used hardcoded `'lunch'` parameter for all meals, ranking everything for the middle of the route.

### Solution

**Separate Per-Meal Generation**: Each meal type gets its own AI generation pass with proper zone optimization.

```typescript
// OLD (buggy):
const restaurants = await generateWithAI(..., 'lunch', 30);
// All 30 restaurants ranked for lunch zone
// Then unsuccessfully re-ranked for breakfast/dinner

// NEW (correct):
for (const meal of ['breakfast', 'lunch', 'dinner']) {
  const restaurants = await generateWithAI(..., meal, corridorWidth);
  // Each meal gets properly zone-optimized restaurants
}
```

### Benefits

1. **No Backtracking**: Meals align with your actual route progression
2. **Optimized Timing**: Breakfast near hotel (start of day), dinner near end
3. **Energy Efficiency**: Don't walk 20 minutes before first meal
4. **Geographic Distribution**: Restaurants spread across route, not clustered

---

## Code References

### Key Files

1. **[services/hybridRecommendationEngine.ts](museum guide/CultureGuide/services/hybridRecommendationEngine.ts)**
   - Main recommendation logic
   - Separate per-meal AI generation (lines 484-544)
   - Cache management

2. **[utils/recommendationRanker.ts](museum guide/CultureGuide/utils/recommendationRanker.ts)**
   - Scoring algorithm (lines 25-256)
   - Route progression scoring
   - Hotel proximity bonuses

3. **[utils/routePathGenerator.ts](museum guide/CultureGuide/utils/routePathGenerator.ts)**
   - Route path generation (lines 136-175)
   - Hotel as route start point
   - OSRM integration

4. **[types/index.ts](museum guide/CultureGuide/types/index.ts)**
   - Data model with `hotelLocation` field (lines 121-133)

---

## Performance & Cost

### API Costs

**First Load** (cache miss):
- Breakfast: ~$0.16 (AI generation + ranking)
- Lunch: ~$0.16
- Dinner: ~$0.16
- **Total**: ~$0.48

**Subsequent Loads** (cache hit):
- **Cost**: $0.00 (cached for 7 days)

### Why Separate Generation is Worth It

**Cost Comparison**:
- Old (buggy): $0.16 for one bulk generation → Wrong results, clustering
- New (correct): $0.48 for three separate generations → Correct distribution

**Value**: Spending an extra $0.32 to get correct, distributed recommendations is worthwhile. The cost is only paid once per route/city combination, then cached for 7 days.

---

## Testing & Verification

### How to Test

1. **Create Itinerary**:
   ```
   Staying at [Hotel Name]

   9:00 AM - Louvre Museum
   11:00 AM - Musée de l'Orangerie
   1:00 PM - Lunch
   3:00 PM - Arc de Triomphe
   7:30 PM - Dinner
   ```

2. **Check Console Logs**:
   ```
   [routePathGenerator] Using hotel as route start point
   [HybridEngine] Generating AI for breakfast
   [HybridEngine] Assigned 3 restaurants to breakfast
   [ConvenienceScore] Hotel proximity bonus for breakfast
   ```

3. **Verify Distribution**:
   - Breakfast restaurants: Near hotel (first 33% of route)
   - Lunch restaurants: Mid-route (33-66%)
   - Dinner restaurants: Route end (66-100%)

### Expected Behavior

✅ **Breakfast**: 3 restaurants within 500-800m of hotel
✅ **Lunch**: 5 restaurants in middle section of route
✅ **Dinner**: 5 restaurants near end of route
✅ **No Clustering**: Restaurants geographically distributed
✅ **No Backtracking**: Meals align with route progression

---

## Frequently Asked Questions

### Q: Why is breakfast "far" from my first attraction?

**A**: Breakfast is optimized for your **hotel location** (where you wake up), not your first attraction. If your hotel is far from your first destination, this gap is expected. The alternative would be making you walk 20+ minutes before your first meal.

### Q: Can I get breakfast near my first attraction instead of my hotel?

**A**: Currently, no. The system is designed around the assumption that you start your day at your hotel. If you want breakfast near your first attraction, you could:
1. Choose a hotel near your first attraction
2. Don't mention hotel in itinerary (system will infer hotel = first attraction)

### Q: Why do some restaurants appear in debug mode but not in recommendations?

**A**: The system discovers 20-40 restaurants along your route but only shows the top-scoring ones after applying quality, authenticity, and convenience filters. Restaurants with tourist trap indicators, wrong route zones, or low quality scores are filtered out.

### Q: How does the system handle circular routes (ending near hotel)?

**A**: If your last attraction is near your hotel, dinner recommendations will naturally be in that area (66-100% of route). The system also applies a +3 point bonus for dinner restaurants within 500m of the hotel location.

---

## Summary

The CultureGuide restaurant recommendation algorithm is designed to:

1. ✅ **Distribute recommendations geographically** along your route
2. ✅ **Optimize meal timing** (breakfast near hotel, lunch mid-route, dinner at end)
3. ✅ **Minimize backtracking** and unnecessary walking
4. ✅ **Balance quality with convenience** (high-rated + convenient location)
5. ✅ **Avoid tourist traps** while surfacing authentic local experiences

The result is a curated set of restaurant recommendations that align with your actual journey through the city, ensuring you eat well without wasting time or energy on unnecessary detours.
