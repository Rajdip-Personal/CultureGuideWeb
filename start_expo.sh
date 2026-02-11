#!/bin/bash
# Auto-detect IP and start Expo with QR code
# Usage: ./start_expo.sh [tunnel]

# Check if tunnel mode requested
TUNNEL_MODE=false
if [ "$1" = "tunnel" ]; then
    TUNNEL_MODE=true
    echo "🚇 Tunnel mode enabled - works on any network!"
fi

# Kill any existing Expo server first
echo "🔄 Stopping existing Expo server..."
lsof -ti:8081 | xargs kill -9 2>/dev/null || true
lsof -ti:19000 | xargs kill -9 2>/dev/null || true
lsof -ti:19001 | xargs kill -9 2>/dev/null || true
sleep 2

if [ "$TUNNEL_MODE" = true ]; then
    # TUNNEL MODE: Use ngrok tunnel (works on different networks)
    echo "🚀 Starting Expo server with tunnel..."
    npx expo start --tunnel > /tmp/expo.log 2>&1 &

    echo ""
    echo "=========================================="
    echo "✨ Expo Server Started (Tunnel Mode)"
    echo "=========================================="
    echo ""
    echo "⏳ Waiting for tunnel to initialize (15-30 seconds)..."
    echo "📊 Logs: tail -f /tmp/expo.log"
    echo ""

    # Wait for tunnel URL to appear in logs
    TUNNEL_URL=""
    MAX_ATTEMPTS=30
    ATTEMPT=0

    while [ -z "$TUNNEL_URL" ] && [ $ATTEMPT -lt $MAX_ATTEMPTS ]; do
        sleep 2
        ATTEMPT=$((ATTEMPT + 1))

        # Try to extract tunnel URL from logs
        # Look for patterns like: exp://abc-xyz.ngrok.io or exp://xyz.tunnel.expo.dev
        TUNNEL_URL=$(grep -o "exp://[a-zA-Z0-9\-]*\.\(ngrok\.io\|tunnel\.expo\.dev\)" /tmp/expo.log | head -1)

        if [ -z "$TUNNEL_URL" ]; then
            echo "  Attempt $ATTEMPT/$MAX_ATTEMPTS - still waiting..."
        fi
    done

    if [ -z "$TUNNEL_URL" ]; then
        echo ""
        echo "❌ Could not detect tunnel URL after $MAX_ATTEMPTS attempts"
        echo "📊 Check logs manually: tail -f /tmp/expo.log"
        echo ""
        echo "To stop: lsof -ti:8081 | xargs kill -9"
        echo "=========================================="
        exit 1
    fi

    echo ""
    echo "✅ Tunnel URL detected: $TUNNEL_URL"
    echo ""

    # Update expo_qr.html with tunnel URL
    echo "📝 Generating QR code..."
    sed -i '' "s|exp://[^\"]*|$TUNNEL_URL|g" expo_qr.html

    # Also update the displayed URL text
    DISPLAY_URL=$(echo "$TUNNEL_URL" | sed 's|exp://||')
    sed -i '' "s|<div class=\"url\">.*</div>|<div class=\"url\">$TUNNEL_URL</div>|g" expo_qr.html

    echo "✅ QR code generated"

    # Open QR code in browser
    echo "🌐 Opening QR code in Chrome..."
    open -a "Google Chrome" "$(pwd)/expo_qr.html"

    echo ""
    echo "=========================================="
    echo "✨ Tunnel Mode Ready!"
    echo "=========================================="
    echo ""
    echo "📱 Scan the QR code in Chrome"
    echo "🔗 URL: $TUNNEL_URL"
    echo "📊 Logs: tail -f /tmp/expo.log"
    echo ""
    echo "✅ Your phone can be on ANY network (WiFi, cellular, etc.)"
    echo "⚠️  Slower than LAN mode (goes through ngrok servers)"
    echo ""
    echo "To stop: lsof -ti:8081 | xargs kill -9"
    echo "=========================================="

else
    # NORMAL MODE: Local network with IP detection
    echo "🔍 Detecting current IP address..."
    CURRENT_IP=$(ifconfig | grep "inet " | grep -v 127.0.0.1 | awk '{print $2}' | head -1)

    if [ -z "$CURRENT_IP" ]; then
        echo "❌ Could not detect IP address"
        exit 1
    fi

    echo "✅ Current IP: $CURRENT_IP"

    # Update expo_qr.html with current IP
    echo "📝 Updating QR code HTML..."
    sed -i '' "s|exp://[0-9.]*:8081|exp://$CURRENT_IP:8081|g" expo_qr.html
    sed -i '' "s|<div class=\"url\">exp://[0-9.]*:8081</div>|<div class=\"url\">exp://$CURRENT_IP:8081</div>|g" expo_qr.html

    echo "✅ QR code updated"

    # Open QR code in browser
    echo "🌐 Opening QR code in Chrome..."
    open -a "Google Chrome" "$(pwd)/expo_qr.html"

    # Start Expo server in background
    echo "🚀 Starting Expo server..."
    npx expo start --offline > /tmp/expo.log 2>&1 &

    echo ""
    echo "=========================================="
    echo "✨ Expo Server Started (LAN Mode)"
    echo "=========================================="
    echo ""
    echo "📱 Scan the QR code in Chrome"
    echo "🔗 URL: exp://$CURRENT_IP:8081"
    echo "📊 Logs: tail -f /tmp/expo.log"
    echo ""
    echo "⚠️  Phone must be on same WiFi (192.168.68.x)"
    echo "💡 For different networks, use: ./start_expo.sh tunnel"
    echo ""
    echo "To stop: lsof -ti:8081 | xargs kill -9"
    echo "=========================================="
fi
