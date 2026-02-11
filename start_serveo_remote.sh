#!/bin/bash
# Remote access using serveo.net (SSH-based tunnel)
# Usage: ./start_serveo_remote.sh

echo "🌍 Starting Remote Access with Serveo"
echo "=========================================="
echo ""

# Kill existing servers
echo "🔄 Stopping existing servers..."
lsof -ti:8081 | xargs kill -9 2>/dev/null || true
lsof -ti:19000 | xargs kill -9 2>/dev/null || true
lsof -ti:19001 | xargs kill -9 2>/dev/null || true
sleep 2

# Start Expo server
echo "🚀 Starting Expo development server..."
npx expo start --offline > /tmp/expo.log 2>&1 &
sleep 10

if ! lsof -i:8081 > /dev/null 2>&1; then
    echo "❌ Expo server failed to start"
    exit 1
fi

echo "✅ Expo server started"
echo ""
echo "🌐 Creating SSH tunnel via serveo.net..."
echo "⏳ Wait for tunnel URL (10-15 seconds)..."
echo ""

# Start serveo tunnel and capture URL
# This will output to terminal and keep running
ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -R 0:localhost:8081 serveo.net 2>&1 | while IFS= read -r line; do
    echo "$line"

    # Extract HTTPS URL from output
    if [[ $line =~ https://[a-zA-Z0-9\-]+\.serveo\.net ]]; then
        TUNNEL_URL="${BASH_REMATCH[0]}"
        EXP_URL="${TUNNEL_URL/https:\/\//exp:\/\/}"

        # Save to file
        echo "$EXP_URL" > /tmp/tunnel_url.txt

        # Update QR code HTML
        sed -i '' "s|exp://[^\"]*|$EXP_URL|g" expo_qr.html
        sed -i '' "s|<div class=\"url\">.*</div>|<div class=\"url\">$EXP_URL</div>|g" expo_qr.html

        # Open QR code in browser
        open -a "Google Chrome" "$(pwd)/expo_qr.html" 2>/dev/null || true

        echo ""
        echo "=========================================="
        echo "✨ Remote Access Active!"
        echo "=========================================="
        echo ""
        echo "📱 Scan QR code in Chrome with Expo Go"
        echo "🔗 URL: $EXP_URL"
        echo ""
        echo "✅ Works from anywhere in the world"
        echo "💡 Keep this window open"
        echo ""
        echo "Press Ctrl+C to stop tunnel"
        echo "=========================================="
        echo ""
    fi
done
