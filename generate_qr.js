#!/usr/bin/env node
/**
 * Generate QR Code for Expo Development Server
 */
const qrcode = require('qrcode-terminal');

// Expo connection URL
const expoUrl = 'exp://192.168.68.66:8081';

console.log('\n===========================================');
console.log('   EXPO DEVELOPMENT SERVER QR CODE');
console.log('===========================================\n');
console.log('Scan this QR code with Expo Go app:\n');

// Generate QR code in terminal
qrcode.generate(expoUrl, { small: false }, function (qrcode) {
  console.log(qrcode);
});

console.log('\n===========================================');
console.log(`URL: ${expoUrl}`);
console.log('===========================================\n');
console.log('Instructions:');
console.log('1. Open Expo Go app on your mobile device');
console.log('2. Tap "Scan QR Code"');
console.log('3. Point camera at QR code above');
console.log('4. Wait for app to load\n');
console.log('Note: Ensure your device is on the same WiFi');
console.log('      network (192.168.68.x)\n');
