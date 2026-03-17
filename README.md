# CultureGuide

A React Native Expo application for exploring museums and cultural exhibits.

## Features

- TypeScript support
- Expo Router for file-based navigation
- AsyncStorage for offline data persistence
- Modular folder structure
- Sample museum exhibits data

## Project Structure

```
CultureGuide/
├── app/                    # Expo Router pages (file-based routing)
│   ├── _layout.tsx        # Root layout with offline banner + cache cleanup
│   ├── index.tsx          # Redirect to /countries
│   ├── countries.tsx      # Country selection (France, Italy)
│   ├── countries/         # Country-specific screens
│   ├── cities/            # City hub, itinerary, restaurants, settings, exhibits
│   ├── exhibits/          # Museum exhibits (Musee d'Orsay tours, artworks)
│   └── debug-errors.tsx   # Error debugging screen
├── backend/               # Express.js API proxy server (OpenAI + Google Places)
│   ├── server.js          # Main server with auth, validation, endpoints
│   ├── .env               # API keys (never committed)
│   └── package.json
├── components/            # Reusable UI components (20+)
├── config/                # API and backend configuration
│   ├── api.ts             # Search params, cache TTL, rate limits
│   └── backend.ts         # Backend URL and API endpoints
├── data/                  # Static curated data
│   ├── restaurants/       # Manual curation (paris: 43, rome: 40, venice: 15)
│   ├── landmarks/         # Tourist trap detection landmarks (paris, rome, venice)
│   ├── artworks/          # Museum artwork databases (Musee d'Orsay)
│   ├── cities.ts          # City definitions with coordinates
│   └── sampleData.ts      # Sample exhibit data
├── hooks/                 # Custom React hooks
│   └── useNetworkStatus.ts
├── services/              # Business logic and API services
│   ├── hybridRecommendationEngine.ts  # 3-tier recommendation orchestrator
│   ├── storageService.ts  # AsyncStorage wrapper + cache cleanup
│   └── ...                # 7 more service modules
├── types/                 # TypeScript type definitions
│   └── index.ts
├── utils/                 # Pure utility functions
│   ├── recommendationRanker.ts  # Core scoring engine (v5)
│   └── ...                # 9 more utility modules
├── __tests__/             # Regression test suite (npx jest)
│   ├── scoring/           # Scoring algorithm tests
│   ├── utils/             # Utility function tests
│   └── data/              # Data validation tests
└── __mocks__/             # Jest mock modules
```

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Expo Go app on your mobile device (optional)

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm start
```

3. Run on your device:
- Scan the QR code with Expo Go (Android) or Camera app (iOS)
- Or press `i` for iOS simulator
- Or press `a` for Android emulator
- Or press `w` for web browser

## Available Scripts

- `npm start` - Start the Expo development server
- `npm run android` - Run on Android device/emulator
- `npm run ios` - Run on iOS device/simulator
- `npm run web` - Run in web browser

## Quick Start with Auto-IP Detection

**Recommended:** Use the automated start script that handles dynamic IP changes:

```bash
./start_expo.sh         # LAN mode (same WiFi)
./start_expo.sh tunnel  # Tunnel mode (any network)
```

### LAN Mode (Default)

**What it does:**
1. ✅ Auto-detects your current IP address
2. ✅ Updates the QR code with the correct IP
3. ✅ Stops any existing Expo server
4. ✅ Starts the Expo development server
5. ✅ Opens QR code in Chrome for easy scanning

**Why use this?**
- No need to manually update IP addresses when they change
- No static IP required
- QR code automatically updates with your current network IP
- Works seamlessly across different WiFi networks
- **Fastest connection speed**

**Requirements:** Phone and laptop on same WiFi

### Tunnel Mode (NEW)

**When phone and laptop are on different networks:**

```bash
./start_expo.sh tunnel
```

**What it does:**
- Creates ngrok tunnel (works on any network)
- Phone can be on cellular or different WiFi
- **Automatically generates QR code in Chrome** (just like LAN mode!)
- Waits for tunnel to initialize (15-30 seconds)

**Trade-offs:** Slower than LAN mode, requires internet, takes longer to start

### Remote Access Mode (TRAVEL MODE) 🌍

**For traveling - access your dev server from anywhere in the world:**

```bash
./start_expo_remote.sh
```

**What it does:**
- Creates a public tunnel using localtunnel
- Works from ANY location (different countries, cellular, any WiFi)
- Server runs on your laptop at home/hotel
- Access from your phone anywhere in the world
- **Automatically generates QR code in Chrome**
- No account or authentication required

**Perfect for:**
- ✅ Testing while traveling
- ✅ Running server at hotel, testing at museum
- ✅ Keeping laptop at home, access from anywhere
- ✅ No need to carry laptop everywhere

**Requirements:**
- Laptop must stay on and connected to power
- Laptop must stay connected to internet
- Prevent laptop from sleeping (System Settings → Energy → Prevent sleeping when plugged in)

**Trade-offs:**
- Slowest option (goes through public tunnel servers)
- Requires laptop to stay on
- Tunnel URL changes each restart

**How to use on your trip:**
1. Before leaving: Start the script on your laptop
2. Save the exp:// URL that appears (or bookmark the QR page)
3. Leave laptop running at hotel/home
4. Access from your phone anywhere in the world

### First Time Setup

```bash
chmod +x start_expo.sh  # Make the script executable (only needed once)
./start_expo.sh         # Start the server
```

### Logs & Management

**View logs:**
```bash
tail -f /tmp/expo.log   # View server logs
```

**Stop server:**
```bash
lsof -ti:8081 | xargs kill -9
```

## Technologies

- React Native
- Expo SDK
- TypeScript
- Expo Router
- AsyncStorage
- React Native Safe Area Context
- React Native Screens

## Storage

The app uses AsyncStorage to persist data locally:
- Exhibits data
- User favorites
- App preferences
- AI-generated restaurant recommendations (7-day cache)
- Itinerary data

Data persists across app restarts and works offline.

## Documentation

- **[DEVELOPMENT.md](DEVELOPMENT.md)** - Detailed development guide
  - Smart cache system architecture
  - Dynamic IP handling
  - Performance optimizations
  - Debugging tips
  - Cost tracking
  - Troubleshooting

## QR Code Page

The `expo_qr.html` file provides a beautiful QR code display page that:
- Shows the current server URL
- Auto-updates via `start_expo.sh`
- Displays connection instructions
- Lists recent features and fixes

Open it in Chrome when using the auto-start script, or manually:
```bash
open -a "Google Chrome" expo_qr.html
```
