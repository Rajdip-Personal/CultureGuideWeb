#!/bin/bash
# Start Expo server for remote access (works from anywhere in the world)
# Uses localtunnel to create a public URL for your local server
# Usage: ./start_expo_remote.sh

echo "🌍 Starting Expo in Remote Access Mode"
echo "=========================================="
echo ""

# Kill any existing Expo server and tunnel
echo "🔄 Stopping existing servers..."
lsof -ti:8081 | xargs kill -9 2>/dev/null || true
lsof -ti:19000 | xargs kill -9 2>/dev/null || true
lsof -ti:19001 | xargs kill -9 2>/dev/null || true
pkill -f "start_tunnel.js" 2>/dev/null || true
pkill -f "lt --port 8081" 2>/dev/null || true
sleep 2

# Start Expo server in background (offline mode for faster startup)
echo "🚀 Starting Expo development server..."
npx expo start --offline > /tmp/expo.log 2>&1 &
EXPO_PID=$!

echo "⏳ Waiting for Expo to start (10 seconds)..."
sleep 10

# Check if Expo started successfully
if ! lsof -i:8081 > /dev/null 2>&1; then
    echo "❌ Error: Expo server failed to start"
    echo "📊 Check logs: tail -f /tmp/expo.log"
    exit 1
fi

echo "✅ Expo server started successfully"
echo ""

# Start tunnel using Node.js script (captures URL automatically)
cd "/Users/x7c6/museum guide/CultureGuide"
NODE_TLS_REJECT_UNAUTHORIZED=0 node start_tunnel.js

# Note: The node script will keep running until Ctrl+C
# It handles:
#   - Creating the tunnel
#   - Capturing the URL
#   - Generating QR code
#   - Opening Chrome
#   - Keeping tunnel alive
