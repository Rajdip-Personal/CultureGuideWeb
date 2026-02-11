#!/usr/bin/env node

const localtunnel = require('localtunnel');
const fs = require('fs');
const { exec } = require('child_process');

console.log('🌐 Starting localtunnel...');

(async () => {
  try {
    const tunnel = await localtunnel({ port: 8081 });

    const tunnelUrl = tunnel.url;
    const expoUrl = tunnelUrl.replace('https://', 'exp://');

    console.log('');
    console.log('✅ Tunnel created successfully!');
    console.log('');
    console.log('==========================================');
    console.log('🌍 Remote Access URLs');
    console.log('==========================================');
    console.log('');
    console.log('Tunnel URL:', tunnelUrl);
    console.log('Expo URL:  ', expoUrl);
    console.log('');

    // Save URLs to file
    fs.writeFileSync('/tmp/tunnel_url.txt', expoUrl);

    // Update QR code HTML
    const htmlPath = './expo_qr.html';
    let html = fs.readFileSync(htmlPath, 'utf8');

    // Replace exp:// URLs
    html = html.replace(/exp:\/\/[^"']*/g, expoUrl);

    // Replace URL display text
    html = html.replace(/<div class="url">.*?<\/div>/g, `<div class="url">${expoUrl}</div>`);

    fs.writeFileSync(htmlPath, html);

    console.log('📝 QR code generated');
    console.log('');

    // Open in Chrome
    exec('open -a "Google Chrome" "' + process.cwd() + '/expo_qr.html"', (error) => {
      if (error) {
        console.log('⚠️  Could not open Chrome automatically');
        console.log('   Open expo_qr.html manually in your browser');
      } else {
        console.log('🌐 QR code opened in Chrome');
      }

      console.log('');
      console.log('==========================================');
      console.log('✨ Remote Access Mode Active!');
      console.log('==========================================');
      console.log('');
      console.log('📱 Scan the QR code in Chrome with Expo Go');
      console.log('✅ Works from anywhere in the world');
      console.log('');
      console.log('💡 Keep this window open');
      console.log('💡 Keep laptop plugged in and awake');
      console.log('');
      console.log('Press Ctrl+C to stop the tunnel');
      console.log('');
    });

    tunnel.on('close', () => {
      console.log('');
      console.log('🛑 Tunnel closed');
      process.exit(0);
    });

    // Keep process running
    process.on('SIGINT', () => {
      console.log('');
      console.log('🛑 Stopping tunnel...');
      tunnel.close();
    });

  } catch (err) {
    console.error('');
    console.error('❌ Error creating tunnel:', err.message);
    console.error('');
    console.error('Troubleshooting:');
    console.error('  - Check internet connection');
    console.error('  - Make sure port 8081 is not blocked');
    console.error('  - Try restarting: ./start_expo_remote.sh');
    console.error('');
    process.exit(1);
  }
})();
