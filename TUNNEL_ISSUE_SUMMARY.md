# Remote Tunnel Issue Summary

## Goal
Need to access Expo React Native development server (port 8081) remotely from anywhere in the world for travel use case:
- **Setup**: Laptop at hotel running dev server
- **Access**: Phone on cellular/WiFi at museums scanning QR code in Expo Go app
- **Requirement**: Expo Go ONLY accepts QR codes (no manual URL entry)

## Environment
- **OS**: macOS (Darwin 23.6.0)
- **Node**: v22.20.0
- **Expo CLI**: 54.0.22
- **Project**: React Native Expo app on port 8081

## What We've Tried

### 1. Localtunnel (npm package)
**Command**:
```bash
npm install localtunnel
NODE_TLS_REJECT_UNAUTHORIZED=0 node start_tunnel.js
```

**Issue**:
- SSL certificate verification fails: `"self-signed certificate in certificate chain"`
- Process hangs indefinitely with no URL output
- Even with SSL verification disabled, no tunnel URL generated
- Axios 0.21.4 (used by localtunnel) has known SSL issues on macOS

**Error from debug logs**:
```
tunnel server offline: self-signed certificate in certificate chain, retry 1s
```

### 2. Serveo.net (SSH-based)
**Command**:
```bash
ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -R 0:localhost:8081 serveo.net
```

**Issue**:
```
Warning: remote port forwarding failed for listen port 0
```

**Notes**:
- SSH connection succeeds
- Host key accepted
- But port forwarding fails on serveo's end

### 3. Expo Built-in Tunnel (ngrok)
**Command**:
```bash
npx expo start --tunnel
```

**Issue**:
```
CommandError: TypeError [ERR_INVALID_ARG_TYPE]: The "file" argument must be of type string. Received null
Check the Ngrok status page for outages: https://status.ngrok.com/
```

**Also tried**: `npx expo login` fails with:
```
TypeError: fetch failed
```

**Note**: Requires Expo account login which is failing due to network/auth issues

### 4. ngrok Direct Install Attempts

**All ngrok download attempts fail with same error**:

**Attempt 1 - Homebrew**:
```bash
brew install ngrok
```
**Error**: `curl: (35) Recv failure: Connection reset by peer`

**Attempt 2 - Manual download**:
```bash
curl -L https://bin.ngrok.com/ngrok-v3-stable-darwin-arm64.tgz -o ngrok.tgz
```
**Error**: `curl: (35) Recv failure: Connection reset by peer`

**Attempt 3 - npm install**:
```bash
npm install -g ngrok
```
**Error**:
```
RequestError: read ECONNRESET
code: 'ECONNRESET'
Failed downloading from: https://bin.equinox.io/c/bNyj1mQVY4c/ngrok-v3-stable-darwin-arm64.zip
Connection resets during TLS handshake
```

**Root Cause Analysis**:
- All ngrok download sources blocked (bin.ngrok.com, bin.equinox.io)
- Connection resets during TLS handshake phase
- Likely firewall, ISP, or network policy blocking ngrok domains
- Affects all installation methods (Homebrew, direct download, npm)

**Diagnostic Test (curl -v https://ngrok.com)**:
```
✅ DNS resolution: SUCCESS (54.183.128.89, 13.52.160.34, etc.)
✅ TCP connection: SUCCESS (Connected to port 443)
❌ TLS handshake: FAILED (Connection reset by peer)
```

**Conclusion**: Network-level filtering is actively blocking TLS connections to ngrok.com during the handshake phase. This is characteristic of:
- Deep Packet Inspection (DPI) blocking VPN/tunnel services
- Corporate/ISP firewall blocking ngrok specifically
- Hotel/Public WiFi restrictions on tunnel services

**This is critical**: ngrok is the most reliable tunneling solution, but is actively blocked by network infrastructure

## What Works
✅ Expo server runs fine on port 8081
✅ LAN mode works (same WiFi network)
✅ QR code generation works
✅ Chrome auto-opens QR code

## What Doesn't Work
❌ Any tunnel service to create public URL
❌ Getting exp:// URL that works from anywhere

## Ideal Solution Needed
A way to:
1. Create public tunnel to `localhost:8081`
2. Get an `https://` or `exp://` URL
3. Convert to QR code for Expo Go
4. No authentication preferred (but willing if necessary)
5. Free tier acceptable for development

## Alternatives We Haven't Tried Yet
- ngrok installed directly (via Homebrew) - download failed earlier
- Cloudflare Tunnel (too complex setup)
- bore (doesn't return HTTP URLs, incompatible)
- pinggy.io (similar to serveo, might have same issues)
- Paid tunnel services

## Workaround That Works But Not Ideal
**Mobile Hotspot**:
- Turn phone into hotspot
- Connect laptop to phone's hotspot
- Use LAN mode `./start_expo.sh`
- Both devices on same network

**Why not ideal**: Uses phone as hotspot continuously, drains battery

## Question for Community
How can I reliably create a public tunnel to my local Expo dev server (port 8081) that:
- Works on macOS with Node v22
- Generates a URL I can convert to QR code
- Doesn't require complex authentication setup
- Is reliable for multi-day travel use

Any working tunnel solution or alternative approach would be appreciated!

## Code Repository
CultureGuide - React Native Expo app
Location: `/Users/x7c6/museum guide/CultureGuide`

## Files We Created
- `start_expo_remote.sh` - Localtunnel script with SSL workaround
- `start_serveo_remote.sh` - Serveo SSH tunnel script
- `start_tunnel.js` - Node.js wrapper for localtunnel
- `start_expo.sh tunnel` - Expo built-in tunnel mode

All scripts fail to generate working tunnel URL.
