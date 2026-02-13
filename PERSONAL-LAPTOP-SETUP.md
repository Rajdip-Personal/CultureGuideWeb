# Personal MacBook Air Setup Guide

This guide will help you set up the CultureGuide project on your personal MacBook Air for running the Expo development server.

## Overview

**Development Flow:**
- **Office Laptop:** Write code, commit, push to GitHub
- **Personal MacBook Air:** Pull code, run Expo server, connect iPhone
- **iPhone:** Test the app via development build (no tunnel needed!)

---

## Part 1: Initial Setup (One-Time)

### Step 1: Install Prerequisites

#### 1.1 Install Node.js (if not already installed)

**Option A: Using Homebrew (Recommended)**
```bash
# Install Homebrew if you don't have it
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install Node.js
brew install node

# Verify installation
node --version  # Should show v16+ (v22.20.0 recommended)
npm --version
```

**Option B: Download from nodejs.org**
- Go to: https://nodejs.org/
- Download "LTS" version
- Run installer

#### 1.2 Install Git (if not already installed)
```bash
# Check if git is installed
git --version

# If not installed, install via Homebrew
brew install git
```

### Step 2: Clone the Repository

```bash
# Navigate to where you want the project
cd ~/Documents  # or your preferred location

# Clone the repository
git clone https://github.com/Rajdip-Personal/CultureGuide.git

# Enter the project directory
cd CultureGuide
```

### Step 3: Install Project Dependencies

```bash
# Install all npm packages (this will take 2-3 minutes)
npm install
```

### Step 4: Set Up Environment Variables

```bash
# Copy the example environment file
cp .env.example .env

# Open .env in a text editor
nano .env
# OR
open -e .env
```

**Add your API keys:**
```
EXPO_PUBLIC_OPENAI_API_KEY=sk-proj-your-openai-key-here
EXPO_PUBLIC_GOOGLE_PLACES_API_KEY=your-google-places-key-here
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your-google-maps-key-here
```

**To get API keys (if you don't have them):**
- OpenAI: https://platform.openai.com/api-keys
- Google Places/Maps: https://console.cloud.google.com/apis/credentials

Save and close the file (in nano: `Ctrl+X`, then `Y`, then `Enter`)

### Step 5: Install EAS CLI

```bash
npm install -g eas-cli

# Verify installation
eas --version
```

### Step 6: Login to Expo Account

**Important:** Connect to mobile hotspot or ensure good internet connection for this step.

```bash
eas login
```

Enter your Expo account credentials:
- Email or username
- Password
- Two-factor code (if enabled)

**Don't have an Expo account?**
```bash
eas register
```

### Step 7: Configure EAS for iOS Development Build

```bash
# Initialize EAS configuration
eas build:configure
```

When prompted:
- Choose platform: **iOS**
- Generate a new project ID: **Yes**

This creates `eas.json` file.

### Step 8: Start Your First iOS Development Build

```bash
# Start the build (this takes 10-15 minutes on Expo's servers)
eas build --profile development --platform ios
```

**What happens:**
1. Code is uploaded to Expo's build servers
2. Expo builds the iOS development client
3. You'll get a link to download or install via TestFlight

**When build completes, you'll see:**
```
✔ Build finished
Install the build on your device:
https://expo.dev/accounts/YOUR_ACCOUNT/projects/CultureGuide/builds/BUILD_ID
```

### Step 9: Install on iPhone

**Option A: TestFlight (Recommended)**
- Expo will guide you through TestFlight setup
- You'll get an email invite
- Install TestFlight app from App Store
- Accept invite and install CultureGuide

**Option B: Direct Install (if you have paid Apple Developer account)**
- Download IPA file from Expo
- Install via Xcode or Apple Configurator

---

## Part 2: Daily Development Workflow

### On Office Laptop (Where You Write Code)

```bash
cd "/Users/x7c6/museum guide/CultureGuide"

# Make your code changes in VS Code or any editor
# ...

# Commit and push changes
git add .
git commit -m "Description of your changes"
git push origin main
```

### On Personal MacBook Air (Where You Run Server)

#### Pull Latest Changes
```bash
cd ~/Documents/CultureGuide  # or wherever you cloned it

# Pull latest code from GitHub
git pull origin main
```

#### Start Expo Development Server
```bash
npx expo start --dev-client
```

**What you'll see:**
```
Metro waiting on exp://192.168.1.XXX:8081
› Press s │ switch to Expo Go
› Press a │ open Android
› Press i │ open iOS simulator
› Press j │ open debugger
› Press r │ reload app
› Press m │ toggle menu
```

#### Connect iPhone to Server

**Ensure iPhone and MacBook Air are on the same WiFi network!**

1. **Open the CultureGuide app** on your iPhone (the dev build you installed via TestFlight)

2. **Shake the device** OR **press with 3 fingers** to open dev menu

3. **Select "Reconnect"** or it should auto-connect

**If not auto-connecting:**
- Note the IP from terminal: `exp://192.168.1.XXX:8081`
- In dev menu, tap "Enter URL manually"
- Enter the exp:// URL

### When You Make Changes on Office Laptop

1. **Office laptop:** Push changes to GitHub
   ```bash
   git push origin main
   ```

2. **Personal laptop:** Pull changes
   ```bash
   git pull origin main
   ```

3. **The app will hot-reload automatically!** 🎉

---

## Part 3: Troubleshooting

### iPhone Can't Connect to Server

**Check 1: Same WiFi Network**
```bash
# On MacBook Air, check IP address
ifconfig | grep "inet " | grep -v 127.0.0.1
```

Your iPhone should be on the same network with IP like `192.168.1.XXX`

**Check 2: Firewall**
```bash
# Check if macOS firewall is blocking
# System Preferences → Security & Privacy → Firewall
# Make sure it's OFF or Node/Expo is allowed
```

**Check 3: Restart Metro**
```
# In terminal where Metro is running, press:
r  # reload
# OR
Ctrl+C to stop, then start again:
npx expo start --dev-client
```

### Build Failed

**Common Issues:**

1. **Network timeout during build:**
   - Use mobile hotspot or more stable connection
   - Retry: `eas build --profile development --platform ios`

2. **Apple Developer Account issues:**
   - EAS can build without paid account using Expo's provisioning
   - Follow prompts during `eas build` to register devices

3. **Bundle identifier conflicts:**
   - EAS will suggest a unique bundle ID
   - Accept the suggested one

### Hot Reload Not Working

```bash
# In terminal where Metro is running:
r  # Manual reload

# Or on iPhone:
# Shake device → Reload
```

### Need to Rebuild (When to Rebuild)

You only need to rebuild the iOS app when you:
- ✅ Add new native dependencies (expo packages with native code)
- ✅ Change app.json configuration (name, icon, permissions)
- ✅ Update Expo SDK version

You DON'T need to rebuild for:
- ❌ JavaScript/TypeScript code changes (hot reload handles this)
- ❌ UI changes
- ❌ Adding new screens/components

**To rebuild:**
```bash
eas build --profile development --platform ios
```

---

## Part 4: Useful Commands

### Git Commands
```bash
# Pull latest changes
git pull origin main

# Check what changed
git status
git diff

# Discard local changes (if needed)
git reset --hard origin/main
```

### Expo Commands
```bash
# Start dev server
npx expo start --dev-client

# Start with cache cleared
npx expo start --dev-client --clear

# Check Expo doctor (diagnose issues)
npx expo-doctor

# Update Expo CLI
npm install -g expo-cli@latest
```

### EAS Commands
```bash
# Check login status
eas whoami

# List builds
eas build:list

# Create new build
eas build --profile development --platform ios

# Check build status
eas build:view BUILD_ID
```

### npm Commands
```bash
# Install new package
npm install package-name

# Update dependencies
npm update

# Check for outdated packages
npm outdated
```

---

## Part 5: Tips & Best Practices

### 1. Keep Dependencies in Sync

When office laptop adds new packages:
```bash
# On personal laptop after pulling
npm install  # Installs new packages from package.json
```

### 2. Use LAN Mode Only

Since you're on the same WiFi, no tunnels needed:
```bash
npx expo start --dev-client  # Default is LAN mode
```

### 3. Keep Metro Running

Leave Metro running in a terminal tab. When you pull changes, it auto-reloads.

### 4. Quick Restart

If things feel buggy:
```bash
# Stop Metro: Ctrl+C
# Clear cache and restart:
npx expo start --dev-client --clear
```

### 5. Check Logs

View detailed logs:
```bash
# iOS device logs
npx react-native log-ios

# Or view in app by shaking device → Show Perf Monitor
```

---

## Part 6: Network Setup for Hotel Travel

When traveling and both devices need internet:

### Option A: Both on Hotel WiFi (Easiest)
1. Connect MacBook Air to hotel WiFi
2. Connect iPhone to same hotel WiFi
3. Start server: `npx expo start --dev-client`
4. App auto-connects

### Option B: MacBook Creates Hotspot
1. MacBook Air connected to hotel WiFi
2. MacBook shares connection via hotspot:
   - System Preferences → Sharing → Internet Sharing
3. iPhone connects to MacBook's hotspot
4. Start server: `npx expo start --dev-client`

### Option C: iPhone Hotspot (If Hotel WiFi Unreliable)
1. iPhone creates hotspot
2. MacBook Air connects to iPhone hotspot
3. Start server: `npx expo start --dev-client`
4. Open app on iPhone - it auto-connects

**Note:** No tunnel services needed! 🎉

---

## Quick Reference Card

### Daily Use Commands

**On Office Laptop:**
```bash
# After making changes
git add .
git commit -m "Your message"
git push origin main
```

**On Personal MacBook Air:**
```bash
# Pull changes
git pull origin main

# Start server (leave running)
npx expo start --dev-client

# If server is already running, just pull - it auto-reloads!
```

**On iPhone:**
- Open CultureGuide app
- Shake to open dev menu if needed
- Changes appear automatically

### Emergency Commands

```bash
# Server not responding - restart with cache clear
npx expo start --dev-client --clear

# Git issues - reset to GitHub version
git reset --hard origin/main

# Rebuild app (after native changes)
eas build --profile development --platform ios
```

---

## Support & Resources

- **Expo Documentation:** https://docs.expo.dev/
- **EAS Build Guide:** https://docs.expo.dev/build/setup/
- **React Native Docs:** https://reactnative.dev/

---

**Questions or Issues?**

If you run into problems, check:
1. This guide's Troubleshooting section
2. Your Git repository: https://github.com/Rajdip-Personal/CultureGuide
3. Expo dashboard: https://expo.dev/

Good luck with your development! 🚀
