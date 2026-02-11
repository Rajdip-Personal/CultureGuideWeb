# Testing the Itinerary Parser Implementation

## ✅ What's Been Implemented

We've successfully built the foundation for the itinerary-driven restaurant feature:

### 1. **Type Definitions** ([types/index.ts](types/index.ts))
- `DailyItinerary`, `ItineraryAttraction`
- `RoutePath`, `RoutePoint`
- `RestaurantRecommendation`, `SignatureDish`
- `TokenUsage` (for OpenAI API tracking)

### 2. **Storage Service** ([services/storageService.ts](services/storageService.ts))
- Save/retrieve itineraries
- Token usage tracking
- Geocoding cache (30-day TTL)

### 3. **AI-Powered Itinerary Parser** ([services/itineraryParser.ts](services/itineraryParser.ts))
- OpenAI GPT-4o-mini integration
- Flexible input format (handles any text)
- Token tracking with 2M limit + 75% warning
- Cost: ~$0.00018 per parse

### 4. **Paris Landmarks Database** ([data/landmarks/paris.ts](data/landmarks/paris.ts))
- Top 10 landmarks (Eiffel Tower, Louvre, Notre-Dame, etc.)
- Alias support for flexible matching
- Tourist magnitude scoring

## ⚠️ Security Note

**IMPORTANT**: The current implementation uses `dangerouslyAllowBrowser: true` which exposes the API key in the browser. This is **ONLY for testing purposes**.

For production, you should:
1. Create a backend API endpoint (e.g., Express/Node.js server)
2. Move the OpenAI API calls to the backend
3. Have the mobile app call your backend instead of OpenAI directly
4. Store the API key only on the server (never expose it to the client)

This is standard practice for any API that requires authentication.

## 🧪 How to Test

### Step 1: Set Up OpenAI API Key

1. Get an API key from [OpenAI Platform](https://platform.openai.com/api-keys)
2. Open the `.env` file in the project root
3. Replace `your-openai-api-key-here` with your actual API key:
   ```
   EXPO_PUBLIC_OPENAI_API_KEY=sk-...your-key-here
   ```

### Step 2: Restart Development Server

```bash
# Stop the current server (Ctrl+C)
npm start
```

### Step 3: Navigate to Test Screen

Once the app loads:
1. Open the app in your browser/simulator
2. Navigate to: `http://localhost:8081/test-itinerary`
   - Or use the Expo dev menu to navigate to the test route

### Step 4: Test the Features

The test screen provides three test buttons:

#### **1. Parse with AI** 🤖
- Tests the OpenAI itinerary parser
- Pre-filled with sample itinerary text:
  ```
  9:00 AM - Louvre Museum (2 hours)
  Lunch break
  2:00 PM - Walk to Notre Dame
  3:00 PM - Notre Dame Cathedral (1 hour)
  Evening - Eiffel Tower
  ```
- Edit the text to try different formats:
  - "Morning at the Louvre" ✅
  - "spending afternoon at sacre coeur" ✅
  - "lunch break in marais" ✅
  - "9am - versailles (3hrs)" ✅

#### **2. Test Landmarks** 📍
- Tests the local landmark database
- Shows all 10 Paris landmarks
- Verifies alias matching works

#### **3. Load Saved** 💾
- Tests storage persistence
- Loads previously saved itinerary from AsyncStorage
- Verifies data survives app restart

### Expected Results

When you click **"Parse with AI"**:

✅ You should see:
- **Token Usage Stats** box showing:
  - Tokens used
  - Percentage of 2M limit
  - Cost estimate
- **Results** box showing:
  - Parsed attractions with times and durations
  - `foundInDatabase: true` for recognized landmarks
  - Coordinates for each attraction (if found in database)
  - Warning message if approaching token limit (75%+)

✅ Storage test:
- Alert: "Success! Itinerary parsed and saved successfully"
- Clicking "Load Saved" retrieves the data

## 📊 What to Look For

### ✅ Success Indicators:
1. **AI Parser works**: Handles various input formats
2. **Landmark matching**: Recognizes "louvre", "Louvre Museum", "the louvre" as the same landmark
3. **Coordinates populated**: Attractions from the landmark database have coordinates
4. **Token tracking**: Shows actual API usage and cost
5. **Storage works**: Can save and retrieve itineraries

### ⚠️ Potential Issues:

**"API Key Missing" alert**:
- Solution: Set `EXPO_PUBLIC_OPENAI_API_KEY` in `.env` file
- Restart the dev server

**"Failed to parse itinerary"**:
- Check console for error details
- Verify API key is valid
- Check network connection

**No coordinates for attractions**:
- Expected for non-landmark attractions (e.g., "random café")
- Landmarks in database will have coordinates
- Others will need Google Geocoding API (Phase 2)

## 💰 Cost Monitoring

The test screen shows real-time token usage:
- **Average parse**: 400 input + 200 output tokens = ~$0.00018
- **2M token limit**: Allows ~10,000 parses before warning
- **Reset**: Automatically resets after 30 days

## 🎯 Next Steps

After confirming the foundation works, we'll implement:
1. Geocoding service (Google API integration)
2. Route path generator (300m intervals)
3. Tourist trap detector (scoring algorithm)
4. Recommendation ranker
5. UI components (itinerary input screen, restaurant cards)

## 📝 Test Scenarios

Try these to verify robustness:

### Scenario 1: Various Time Formats
```
Morning - Louvre
Afternoon at Notre Dame
Evening near Eiffel Tower
```

### Scenario 2: Mixed Formats
```
9:00 AM Louvre (2h)
lunch
2pm notre dame cathedral
evening - walk around champs elysees
```

### Scenario 3: Placeholders
```
Breakfast at hotel
Morning - Versailles (3 hours)
Lunch break
Afternoon - Musée d'Orsay
Dinner reservations
```

### Scenario 4: Unrecognized Places
```
Morning - Random Café in Marais
Lunch at L'As du Fallafel
Afternoon - Shakespeare and Company bookstore
```
(Parser should handle these gracefully, but won't find coordinates in local DB)

## 🐛 Reporting Issues

If you encounter issues:
1. Check the console for error messages
2. Verify `.env` file is configured correctly
3. Confirm development server was restarted
4. Test with simpler input first

## 📈 Performance Notes

- **First parse**: ~1-2 seconds (OpenAI API call)
- **Landmark lookup**: <1ms (local database)
- **Storage**: <10ms (AsyncStorage)
- **Token tracking**: Persists across app restarts
