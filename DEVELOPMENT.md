# Development Guide

## Quick Start

### Starting the Development Server

Use the automated script to handle dynamic IP addresses:

```bash
./start_expo.sh
```

This script:
- Auto-detects your current IP address
- Updates QR code HTML with the correct IP
- Stops any existing Expo server
- Starts new server in background
- Opens QR code page in Chrome

### Manual Start (Alternative)

If you prefer manual control:

```bash
# Start Expo server
npx expo start --offline

# Or with cache clearing
npx expo start --offline --clear
```

## Network Configuration

### Three Connection Modes

The app supports three connection modes: **LAN Mode** (default), **Tunnel Mode**, and **Remote Access Mode**.

#### LAN Mode (Default) - Same WiFi Network

**Usage:**
```bash
./start_expo.sh
```

**How it works:**
1. Detects your current IP using `ifconfig`
2. Updates `expo_qr.html` with the new IP
3. Generates QR code with format: `exp://YOUR_IP:8081`
4. Opens QR code in Chrome for easy scanning

**Requirements:**
- Phone and laptop on same WiFi network
- Fastest connection speed

**If your IP changes:**
Simply run `./start_expo.sh` again - no manual configuration needed!

#### Tunnel Mode - Any Network (NEW)

**Usage:**
```bash
./start_expo.sh tunnel
```

**How it works:**
1. Uses Expo's built-in ngrok tunnel
2. Waits for tunnel URL to be generated (15-30 seconds)
3. Automatically extracts tunnel URL from logs
4. Updates QR code HTML with tunnel URL
5. Opens QR code in Chrome for easy scanning

**Requirements:**
- Phone can be on ANY network (different WiFi, cellular, etc.)
- No same-network requirement
- Internet connection required

**When to use:**
- ✅ Testing on cellular data
- ✅ Phone and laptop on different WiFi networks
- ✅ Remote testing
- ✅ Sharing with remote team members

**Trade-offs:**
- ⚠️ Slower than LAN mode (goes through ngrok servers)
- ⚠️ Takes 15-30 seconds to initialize tunnel
- ⚠️ Requires internet connection

**User Experience:**
Just like LAN mode - QR code automatically opens in Chrome. No need to scan from terminal!

#### Remote Access Mode - Travel Mode (NEW) 🌍

**Usage:**
```bash
./start_expo_remote.sh
```

**How it works:**
1. Starts Expo server in offline mode
2. Creates public tunnel using localtunnel (npm package)
3. Waits for tunnel URL to be generated (10-20 seconds)
4. Converts https tunnel URL to exp:// format for Expo Go
5. Updates QR code HTML with tunnel URL
6. Opens QR code in Chrome for easy scanning

**Requirements:**
- Laptop must stay on and connected to power
- Laptop must stay connected to internet (any WiFi)
- Prevent laptop from sleeping:
  - System Settings → Energy → Battery → Prevent automatic sleeping when display is off
  - System Settings → Energy → Power Adapter → Prevent automatic sleeping when display is off
- Phone can be on ANY network anywhere in the world

**When to use:**
- ✅ Testing app while traveling
- ✅ Running dev server at hotel, testing at tourist sites
- ✅ Accessing from different countries
- ✅ No need to carry laptop everywhere
- ✅ Long-term development across multiple networks

**Trade-offs:**
- ⚠️ Slower than LAN and Tunnel modes (public tunnel servers)
- ⚠️ Requires laptop to stay running continuously
- ⚠️ Tunnel URL changes on each restart
- ⚠️ Less stable than direct connection (depends on tunnel service)

**Travel Workflow:**
1. At hotel/home: Start `./start_expo_remote.sh`
2. Note the exp:// URL (or bookmark QR page)
3. Leave laptop plugged in and connected to WiFi
4. Go explore with your phone
5. Access app from anywhere (museum, restaurant, park, etc.)
6. Hot reload works in real-time!

**Stopping the server:**
```bash
lsof -ti:8081 | xargs kill -9  # Stop Expo server
pkill -f 'lt --port'            # Stop tunnel
```

**Logs:**
```bash
tail -f /tmp/expo.log           # Expo server logs
tail -f /tmp/tunnel.log         # Tunnel connection logs
```

**Troubleshooting:**
- If tunnel fails: Restart the script (tunnel URLs are random)
- If connection is slow: Try tunnel mode with Expo login instead
- If laptop sleeps: Check Energy settings and disable auto-sleep
- If WiFi disconnects: Restart the script when reconnected

**User Experience:**
Same seamless experience as LAN mode - QR code automatically opens in Chrome. Save the URL for quick access later!

### IP Detection

The script uses this command to detect your IP:
```bash
ifconfig | grep "inet " | grep -v 127.0.0.1 | awk '{print $2}' | head -1
```

This finds the first non-localhost IPv4 address on your machine.

## Architecture

### AI Restaurant Recommendation System

**3-Tier Hybrid System:**

```
Tier 1: Manual Curation (FREE, INSTANT)
   ↓ (insufficient data)
Tier 2: Cache (FREE, INSTANT)
   ↓ (cache miss or expired)
Tier 3: AI Generation ($0.20-0.40, 20-40 seconds)
```

#### Smart Cache System

**Key Features:**
- Automatic empty meal detection
- Cross-meal deduplication (no duplicate restaurants)
- Route-based cache keys (different routes = different caches)
- 7-day cache expiration

**How it works:**

1. **Empty Meal Detection**
   ```typescript
   if (lunch.length === 0) {
     // Auto-generate AI for lunch
     // Clear bad cache
     // Cache new results
   }
   ```

2. **Cross-Meal Deduplication**
   ```typescript
   const usedRestaurantIds = new Set<string>();

   // Breakfast restaurants tracked
   breakfast.forEach(r => usedRestaurantIds.add(r.id));

   // Lunch filtered to exclude breakfast restaurants
   lunch = lunchResult.filter(r => !usedRestaurantIds.has(r.id));
   ```

3. **Route-Based Caching**
   ```typescript
   const routeHash = generateRouteHash(routePath);
   const cacheKey = `@culture_guide:ai_cache:${cityId}:${routeHash}:${mealType}`;
   ```

### Performance Optimizations

**Implemented:**
1. ✅ Score breakdown caching (eliminates recalculation)
2. ✅ React.memo on RestaurantRecommendationCard
3. ✅ Reduced restaurant count: 20 → 12 (40% faster)
4. ✅ Reduced review count: 5 → 3 (40% less AI input)
5. ✅ FlatList optimizations (removeClippedSubviews, maxToRenderPerBatch)

**Cost Savings:**
- Original: ~$1.00 per city
- Optimized: ~$0.20-0.40 per city
- **76% cost reduction**

## Recent Fixes

### Fixed Issues

1. **"unknown" price display** ✅
   - Hidden when price is unknown or empty
   - Location: `RestaurantRecommendationCard.tsx:115-118`

2. **Restaurant duplication across meals** ✅
   - Implemented cross-meal deduplication
   - Uses Set-based tracking
   - Location: `hybridRecommendationEngine.ts:401-532`

3. **Route starting from wrong location** ✅
   - Fixed Seattle GPS coordinates issue
   - Now uses first attraction coordinates
   - Location: `itinerary.tsx` - uses `generateRoutePath()`

4. **Empty lunch/dinner after cache deduplication** ✅
   - Auto-generates AI for empty meals immediately
   - No manual reload required
   - Location: `hybridRecommendationEngine.ts:461-479`

5. **Dynamic IP support** ✅
   - Created `start_expo.sh` auto-detection script
   - Updates QR code automatically
   - No static IP needed

6. **Time display bug fix** ✅
   - Fixed undefined `getMealTimeLabel()` function
   - Created centralized meal time constants (breakfast=8am, lunch=12pm, dinner=7pm, snack=3pm)
   - Restaurant cards now show proper meal times instead of attraction times
   - Location: [utils/mealTimeUtils.ts](utils/mealTimeUtils.ts) (NEW), [components/RestaurantRecommendationCard.tsx](components/RestaurantRecommendationCard.tsx), [types/index.ts](types/index.ts)
   - **Note:** Clear cache to apply new route progression scores

7. **Tunnel mode support** ✅
   - Added `./start_expo.sh tunnel` command for cross-network testing
   - Uses ngrok tunnel to work on different WiFi networks or cellular
   - No same-network requirement
   - Location: [start_expo.sh](start_expo.sh)
   - **Usage:** `./start_expo.sh tunnel` (slower but works anywhere)

8. **Remote access mode for travel** ✅ 🌍
   - Created `./start_expo_remote.sh` script for accessing dev server from anywhere in world
   - Uses localtunnel to create public URL
   - Perfect for travel: run server at hotel, access from museums/attractions
   - No authentication required
   - Location: [start_expo_remote.sh](start_expo_remote.sh) (NEW)
   - **Usage:** `./start_expo_remote.sh` (keep laptop running, access from anywhere)
   - **Requirement:** Laptop must stay on and connected to internet

## Testing

### Test Venice Manual Curation

Venice now has 15 curated restaurants (Tier 1 manual data). To test AI generation instead, you would need a city without manual data or one with fewer than 10 restaurants.

**Test flow (manual curation):**
1. Create Venice itinerary in app
2. Navigate to restaurants
3. Verify restaurants load instantly (manual Tier 1, no AI needed)
4. Check logs for "Using manual curation" messages
5. Verify all 3 meals load with unique restaurants

### Test Cache System

**Test cache hit:**
1. Create Venice itinerary (triggers AI generation)
2. Wait for completion
3. Create another Venice itinerary with similar route
4. Verify instant load (cache hit)
5. Check logs for "Using cached data"

**Test cache miss (different route):**
1. Create Venice itinerary with different attractions
2. Verify new AI generation (different route hash)
3. Check logs for route hash differences

## Debugging

### View Expo Logs

```bash
tail -f /tmp/expo.log
```

### View React Native Logs

In Expo Go app, shake device → Show Dev Menu → Debug Remote JS

### Check Cache Keys

```bash
# In React Native Debugger console:
import AsyncStorage from '@react-native-async-storage/async-storage';
const keys = await AsyncStorage.getAllKeys();
console.log(keys.filter(k => k.includes('ai_cache')));
```

### Clear Cache

```typescript
// In app or debugger:
import AsyncStorage from '@react-native-async-storage/async-storage';

// Clear specific city/meal cache
await AsyncStorage.removeItem('@culture_guide:ai_cache:venice:abc123:lunch');

// Clear all AI caches
const keys = await AsyncStorage.getAllKeys();
const cacheKeys = keys.filter(k => k.includes('ai_cache'));
await AsyncStorage.multiRemove(cacheKeys);
```

## File Structure

### Key Files

**Recommendation Engine:**
- `services/hybridRecommendationEngine.ts` - Main orchestrator (3-tier system)
- `services/aiReviewAnalyzer.ts` - OpenAI gpt-3.5-turbo via backend proxy
- `services/restaurantApiService.ts` - Google Places API wrapper
- `utils/recommendationRanker.ts` - Composite scoring (0-110)
- `utils/touristTrapDetector.ts` - Authenticity analysis

**UI Components:**
- `components/RestaurantRecommendationCard.tsx` - Context-rich card
- `components/ScoreBreakdownModal.tsx` - Score transparency modal
- `app/cities/[cityId]/restaurants/index.tsx` - Main restaurant screen

**Data:**
- `data/restaurants/paris.ts` - 43 Paris establishments
- `data/restaurants/rome.ts` - 40 Rome establishments
- `data/restaurants/venice.ts` - 15 curated Venice restaurants with weeklyHours

**Scripts:**
- `start_expo.sh` - Auto IP detection and server start
- `generate_qr.js` - Node.js QR code generator (terminal)
- `expo_qr.html` - Browser QR code display

## Environment Variables

Required in `.env.local`:

```bash
EXPO_PUBLIC_OPENAI_API_KEY=sk-...
EXPO_PUBLIC_GOOGLE_PLACES_API_KEY=AIza...
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=AIza...
```

## Cost Tracking

### Current Budget

- **Initial**: $10.00
- **Spent**: ~$0.0004 (testing only)
- **Remaining**: ~$9.9996

### Cost Breakdown

| Action | Cost |
|--------|------|
| Manual curation | $0 |
| Cache hit | $0 |
| AI generation (per city) | $0.20-0.40 |
| - Restaurant search | $0.02 × 10 = $0.20 |
| - Review fetching | $0.017 × 12 = $0.20 |
| - AI extraction | $0.0002 × 12 = $0.0024 |

### Projected Usage

| Scenario | Cost |
|----------|------|
| Paris trip (manual) | $0 |
| Rome trip (manual) | $0 |
| Venice trip (AI first time) | $0.40 |
| Venice trip (cache hit) | $0 |
| 10 users × 2 cities each | ~$8 |

## Troubleshooting

### Metro Bundler Won't Start

```bash
# Clear Metro cache
npx expo start --clear

# Or manually:
rm -rf node_modules/.cache
rm -rf .expo
```

### QR Code Not Updating

```bash
# Verify IP in HTML file
grep "exp://" expo_qr.html

# Re-run auto-start script
./start_expo.sh
```

### App Not Connecting

1. Check device and computer on same WiFi network
2. Check IP address hasn't changed
3. Verify port 8081 is not blocked by firewall
4. Try restarting Expo server

### AI Generation Failing

Check logs for:
- OpenAI API key validity
- Google Places API quota
- Network connectivity
- Review error messages in `/tmp/expo.log`

## Contributing

### Code Style

- Use TypeScript for all new files
- Follow existing naming conventions
- Add JSDoc comments for complex functions
- Use meaningful variable names
- Keep functions under 50 lines when possible

### Commit Messages

Format: `type: description`

Types:
- `feat:` New feature
- `fix:` Bug fix
- `perf:` Performance improvement
- `docs:` Documentation only
- `style:` Code style changes
- `refactor:` Code refactoring
- `test:` Test changes
- `chore:` Build/tooling changes

Example: `fix: hide unknown prices in restaurant cards`

## Phase 4 Roadmap

**Step 9: Scoring Transparency** ✅ (Completed)
- ScoreBreakdownModal component
- Tappable score badge
- Shows 5 score components with explanations

**Step 10: Enhanced Dietary Filtering** (Pending)
- SafeDishBadge component
- CuisineFilterBar component
- Dietary compliance sorting
- Prominent safe dish display

See plan file for detailed implementation specs.
