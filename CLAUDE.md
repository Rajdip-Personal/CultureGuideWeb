# Claude Code Rules — CultureGuide

## BEFORE ANY CHANGE — NON-NEGOTIABLE
1. Run `npx jest` and show full output
2. If any tests fail, fix them before doing anything else
3. Read `CLAUDE_CONTEXT.md` for context — do NOT read all files from scratch
4. Never assume what a file contains — read it first

## TDD WORKFLOW — ALWAYS
- New feature? Write the failing tests first, then implement
- Bug fix? Write a test that reproduces the bug first, then fix it
- Refactor? Ensure all existing tests still pass before and after
- Task is NOT complete until `npx jest` shows all green

## NEVER DO THESE
- Never mark a task done with failing tests
- Never delete a test — update it with a comment explaining why if behavior changed
- Never hardcode SCORING_VERSION — always import it from recommendationRanker.ts
- Never inflate total max score beyond 110 points
- Never remove the 22-minute walk bug regression test
- Never call real APIs (Google Places, OpenAI, OSRM) in tests
- Never use new Date() in tests — use fixed time values
- **Never make code changes without updating ARCHITECTURE.md accordingly**

## KEY FACTS
- SCORING_VERSION = 5 (source of truth: utils/recommendationRanker.ts)
- Total max score = 110 points
  quality(25) + authenticity(20) + convenience(43) + timing(15) + curation(5) + accessibility(2)
- Venice getVeniceRestaurants() returns 15 curated restaurants (bacari, osterie, trattorias, gelaterias)
- Cache key: @culture_guide:ai_cache:${cityId}:${routeHash}:${mealType}:v${SCORING_VERSION}
- Permanent keys never deleted: dietary_preferences, itinerary_*, routing_profile_*
- Hotel proximity bonus only fires if restaurant is <500m from hotel
- Wrong zone penalty = -15 pts (breakfast outside 0-33%, lunch outside 33-66%, dinner outside 66-100%)
- v5: Dinner hotel-return bonus (+5 for near-hotel restaurants at low progression)
- v5: Meal service filter (bakeries/patisseries for breakfast only, restaurants for lunch/dinner)

## PROJECT STRUCTURE (quick reference)
services/          → business logic (hybridRecommendationEngine, storageService, etc.)
utils/             → pure functions (recommendationRanker, routeCorridorSearch, etc.)
__tests__/         → regression suite (run with: npx jest)
__tests__/fixtures → shared test data (import from here, never create inline)
data/restaurants/  → manual curated data (paris: 43, venice: 15, rome: 40)
CLAUDE_CONTEXT.md  → read this for quick context at start of every session
ARCHITECTURE.md    → **CRITICAL**: full system documentation — MUST be updated with every code change

## AFTER EVERY CHANGE
1. Run `npx jest` — show full output including pass/fail count
2. If SCORING_VERSION changed: update it in CLAUDE_CONTEXT.md
3. **Update ARCHITECTURE.md if ANY of these apply:**
   - New feature added (restaurant, museum, or general)
   - New component, service, or utility created
   - New type definition added to types/index.ts
   - Data structure changed (new data files, modified schemas)
   - API endpoint added or changed (backend/server.js)
   - System behavior changed (scoring, caching, routing)
   - New data flow introduced
   - Project structure modified (new directories)
4. Update "Last Session" section in CLAUDE_CONTEXT.md

## TEST FILE LOCATIONS
__tests__/scoring/recommendationRanker.test.ts       → scoring weights, meal zones, hotel bonus
__tests__/utils/routeCorridorSearch.test.ts          → bounding box, proximity filter
__tests__/utils/mealTimeResolver.test.ts             → European meal windows, urgency states
__tests__/utils/hoursChecker.test.ts                 → restaurant open/closed from weeklyHours
__tests__/utils/mealTimeUtils.test.ts                → meal time labels and default times
__tests__/utils/scoreExplanations.test.ts            → human-readable score explanations
__tests__/utils/timeCalculator.test.ts               → time calculation utilities
__tests__/utils/routeOptimizer.test.ts               → museum tour route optimization
__tests__/utils/touristTrapDetectorExtra.test.ts     → tourist trap scoring edge cases
__tests__/data/landmarks.test.ts                     → landmark data validation
__tests__/data/parisLandmarks.test.ts                → Paris landmark data
__tests__/data/romeRestaurants.test.ts               → Rome restaurant data validation
__tests__/data/veniceRestaurants.test.ts             → Venice restaurant data validation

## HOW TO ADD A NEW TEST (copy this pattern)
test('WHAT it tests — WHY it exists', () => {
  // Arrange
  const input = FIXTURE_FROM_FIXTURES_FILE;
  // Act
  const result = functionBeingTested(input);
  // Assert
  expect(result).toBe(expectedValue);
});

## HOW TO UPDATE ARCHITECTURE.MD (mandatory checklist)

**When you add/modify code, update the corresponding ARCHITECTURE.md section:**

### New Component Added
- [ ] Add component to "Components" section
- [ ] Document purpose, props/parameters, features
- [ ] Categorize correctly (Restaurant / Museum / General UI)
- [ ] Update project structure diagram if in new directory

### New Service/Utility Added
- [ ] Add to "Core Systems" section with numbered heading
- [ ] Document file path, purpose, algorithm/logic
- [ ] Show code examples if complex
- [ ] Document integration points with other systems

### New Type Definition Added
- [ ] Add interface to "Type Definitions" section
- [ ] Include all fields with comments
- [ ] Group by category (Restaurant / Museum / General)

### New Feature Added
- [ ] Update "Overview" → Key Features lists
- [ ] Add to "Core Systems" with full documentation
- [ ] Add data flow diagram if applicable
- [ ] Update version history with feature addition

### Data Structure Changed
- [ ] Update "Manual Restaurant Data" if restaurants changed
- [ ] Update counts (Paris: 43, Venice: 15, Rome: 40, Total: 98)
- [ ] Document new data files in "Project Structure"
- [ ] Update type definitions if schema changed

### Backend/API Changed
- [ ] Update "Backend API Proxy Server" section
- [ ] Document new endpoints with request/response examples
- [ ] Update "External APIs" if new API integrated
- [ ] Update "Security Note" if security implications

### Behavior/Algorithm Changed
- [ ] Update algorithm documentation with new logic
- [ ] Update SCORING_VERSION references if scoring changed
- [ ] Update "Data Flow" diagrams if flow changed
- [ ] Add version history entry explaining change

### Project Structure Changed
- [ ] Update complete file tree in "Project Structure"
- [ ] Show new directories with brief descriptions
- [ ] Update "Note" explaining dual-mode or special cases

**After updating ARCHITECTURE.md:**
1. Verify all section numbers are correct (sequential)
2. Update "Last Updated" date at bottom
3. Add entry to "Version History" if significant change
4. Run through document to check for stale references
