#!/usr/bin/env node

/**
 * Fetch Real Opening Hours from Google Places API
 *
 * One-time script that looks up each curated restaurant via the backend proxy
 * and extracts real opening hours from Google Places.
 *
 * Prerequisites:
 *   - Backend server running at localhost:3000
 *   - Valid API key in backend/.env
 *
 * Usage:
 *   node scripts/fetch-real-hours.js
 *
 * Output:
 *   scripts/output/real-hours.json
 */

const fs = require('fs');
const path = require('path');

// --- Configuration ---
const BACKEND_URL = 'http://localhost:3000';
const API_KEY = process.env.CG_API_KEY || '';
const DELAY_MS = 250; // Delay between API calls to respect rate limits
const SEARCH_RADIUS = 200; // meters — tight radius since we have exact coordinates

const DAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

// --- Extract restaurant metadata from TypeScript data files ---

function extractRestaurants(filePath, cityId) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const restaurants = [];

  // Match restaurant entries like: 'paris-1': { name: '...', address: '...', coordinates: { latitude: ..., longitude: ... }, ...
  const entryRegex = /'([a-z]+-\d+)':\s*\{[^}]*name:\s*['"](.+?)['"][^}]*address:\s*['"](.+?)['"][^}]*latitude:\s*([\d.]+)\s*,\s*longitude:\s*([\d.]+)/g;

  let match;
  while ((match = entryRegex.exec(content)) !== null) {
    restaurants.push({
      id: match[1],
      name: match[2].replace(/\\'/g, "'"),
      address: match[3].replace(/\\'/g, "'"),
      latitude: parseFloat(match[4]),
      longitude: parseFloat(match[5]),
      cityId,
    });
  }

  return restaurants;
}

// --- Google Places API calls via backend proxy ---

async function searchPlace(restaurant) {
  const keyword = restaurant.name;
  const response = await fetch(`${BACKEND_URL}/api/places/search`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': API_KEY,
    },
    body: JSON.stringify({
      latitude: restaurant.latitude,
      longitude: restaurant.longitude,
      radius: SEARCH_RADIUS,
      keyword,
      type: 'restaurant',
    }),
  });

  if (!response.ok) {
    throw new Error(`Search failed (${response.status}): ${await response.text()}`);
  }

  const data = await response.json();
  return data.results || [];
}

async function getPlaceDetails(placeId) {
  const response = await fetch(`${BACKEND_URL}/api/places/details/${placeId}`, {
    headers: {
      'X-API-Key': API_KEY,
    },
  });

  if (!response.ok) {
    throw new Error(`Details failed (${response.status}): ${await response.text()}`);
  }

  const data = await response.json();
  return data.result || null;
}

// --- Convert Google Places opening_hours to our WeeklyHours format ---

function convertToWeeklyHours(openingHours) {
  if (!openingHours || !openingHours.periods) return null;

  const weeklyHours = {};

  // Initialize all days
  for (const day of DAY_NAMES) {
    weeklyHours[day] = [];
  }

  for (const period of openingHours.periods) {
    // Handle 24-hour places (only open, no close)
    if (!period.close) {
      for (const day of DAY_NAMES) {
        weeklyHours[day] = [{ open: '00:00', close: '23:59' }];
      }
      return weeklyHours;
    }

    const dayIndex = period.open.day; // 0=Sunday
    const dayName = DAY_NAMES[dayIndex];
    const openTime = formatGoogleTime(period.open.time);
    const closeTime = formatGoogleTime(period.close.time);

    weeklyHours[dayName].push({ open: openTime, close: closeTime });
  }

  // Mark days with no periods as 'closed'
  for (const day of DAY_NAMES) {
    if (weeklyHours[day].length === 0) {
      weeklyHours[day] = 'closed';
    } else {
      // Sort periods by open time
      weeklyHours[day].sort((a, b) => a.open.localeCompare(b.open));
    }
  }

  return weeklyHours;
}

function formatGoogleTime(time) {
  // Google format: "0800" -> "08:00"
  if (!time || time.length !== 4) return time;
  return `${time.slice(0, 2)}:${time.slice(2)}`;
}

// --- Main ---

async function main() {
  // Read API key from backend .env if not provided via environment
  let apiKey = API_KEY;
  if (!apiKey) {
    const envPath = path.join(__dirname, '..', 'backend', '.env');
    if (fs.existsSync(envPath)) {
      const envContent = fs.readFileSync(envPath, 'utf-8');
      const match = envContent.match(/^API_KEY=(.+)$/m);
      if (match) apiKey = match[1].trim();
    }
  }

  if (!apiKey) {
    console.error('ERROR: No API key found. Set CG_API_KEY env var or check backend/.env');
    process.exit(1);
  }

  // Check backend is running
  try {
    const health = await fetch(`${BACKEND_URL}/health`);
    if (!health.ok) throw new Error('unhealthy');
    console.log('Backend server is running.\n');
  } catch {
    console.error('ERROR: Backend server not running at', BACKEND_URL);
    console.error('Start it with: cd backend && npm run dev');
    process.exit(1);
  }

  // Extract restaurants from data files
  const dataDir = path.join(__dirname, '..', 'data', 'restaurants');
  const allRestaurants = [
    ...extractRestaurants(path.join(dataDir, 'paris.ts'), 'paris'),
    ...extractRestaurants(path.join(dataDir, 'rome.ts'), 'rome'),
    ...extractRestaurants(path.join(dataDir, 'venice.ts'), 'venice'),
  ];

  console.log(`Found ${allRestaurants.length} restaurants to look up.\n`);

  // Cost estimate
  const estimatedCost = allRestaurants.length * 2 * 0.017;
  console.log(`Estimated API cost: ~$${estimatedCost.toFixed(2)} (${allRestaurants.length} x 2 calls x $0.017)\n`);

  const results = {};
  const summary = { found: 0, notFound: 0, noHours: 0, permanentlyClosed: 0, errors: 0 };
  const manualCheck = [];

  // Override fetch headers to use the correct API key
  const originalApiKey = API_KEY;

  for (let i = 0; i < allRestaurants.length; i++) {
    const restaurant = allRestaurants[i];
    const progress = `[${i + 1}/${allRestaurants.length}]`;

    try {
      // Step 1: Search for the place
      process.stdout.write(`${progress} ${restaurant.id} (${restaurant.name})... `);

      const searchResponse = await fetch(`${BACKEND_URL}/api/places/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-API-Key': apiKey },
        body: JSON.stringify({
          latitude: restaurant.latitude,
          longitude: restaurant.longitude,
          radius: SEARCH_RADIUS,
          keyword: restaurant.name,
        }),
      });

      if (!searchResponse.ok) {
        throw new Error(`Search failed: ${searchResponse.status}`);
      }

      const searchData = await searchResponse.json();
      const searchResults = searchData.results || [];

      if (searchResults.length === 0) {
        // Try wider search without type restriction
        const retryResponse = await fetch(`${BACKEND_URL}/api/places/search`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-API-Key': apiKey },
          body: JSON.stringify({
            latitude: restaurant.latitude,
            longitude: restaurant.longitude,
            radius: 500,
            keyword: restaurant.name,
          }),
        });

        const retryData = await retryResponse.json();
        if (!retryData.results || retryData.results.length === 0) {
          console.log('NOT FOUND');
          summary.notFound++;
          manualCheck.push({ id: restaurant.id, name: restaurant.name, reason: 'No Google Places match' });
          results[restaurant.id] = { status: 'not_found', name: restaurant.name };
          await sleep(DELAY_MS);
          continue;
        }
        searchResults.push(...retryData.results);
      }

      // Check for permanently closed
      const bestMatch = searchResults[0];
      if (bestMatch.business_status === 'CLOSED_PERMANENTLY') {
        console.log('PERMANENTLY CLOSED!');
        summary.permanentlyClosed++;
        manualCheck.push({
          id: restaurant.id,
          name: restaurant.name,
          reason: 'PERMANENTLY CLOSED — needs replacement',
          googleName: bestMatch.name,
          placeId: bestMatch.place_id,
        });
        results[restaurant.id] = {
          status: 'permanently_closed',
          name: restaurant.name,
          googleName: bestMatch.name,
          placeId: bestMatch.place_id,
        };
        await sleep(DELAY_MS);
        continue;
      }

      // Step 2: Get place details
      await sleep(DELAY_MS);

      const detailsResponse = await fetch(`${BACKEND_URL}/api/places/details/${bestMatch.place_id}`, {
        headers: { 'X-API-Key': apiKey },
      });

      if (!detailsResponse.ok) {
        throw new Error(`Details failed: ${detailsResponse.status}`);
      }

      const detailsData = await detailsResponse.json();
      const details = detailsData.result;

      if (!details || !details.opening_hours || !details.opening_hours.periods) {
        console.log('NO HOURS DATA');
        summary.noHours++;
        manualCheck.push({
          id: restaurant.id,
          name: restaurant.name,
          reason: 'Found but no opening hours data',
          googleName: bestMatch.name,
          placeId: bestMatch.place_id,
        });
        results[restaurant.id] = {
          status: 'no_hours',
          name: restaurant.name,
          googleName: bestMatch.name,
          placeId: bestMatch.place_id,
        };
        await sleep(DELAY_MS);
        continue;
      }

      // Convert hours
      const weeklyHours = convertToWeeklyHours(details.opening_hours);

      console.log('OK');
      summary.found++;
      results[restaurant.id] = {
        status: 'found',
        name: restaurant.name,
        googleName: bestMatch.name,
        placeId: bestMatch.place_id,
        weeklyHours,
        source: 'google_places',
        fetchedAt: new Date().toISOString(),
        weekdayText: details.opening_hours.weekday_text || [],
      };

    } catch (error) {
      console.log(`ERROR: ${error.message}`);
      summary.errors++;
      manualCheck.push({
        id: restaurant.id,
        name: restaurant.name,
        reason: `API error: ${error.message}`,
      });
      results[restaurant.id] = {
        status: 'error',
        name: restaurant.name,
        error: error.message,
      };
    }

    await sleep(DELAY_MS);
  }

  // Write results
  const outputPath = path.join(__dirname, 'output', 'real-hours.json');
  fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));

  // Print summary
  const parisCount = Object.keys(results).filter(k => k.startsWith('paris-')).length;
  const parisFound = Object.entries(results).filter(([k, v]) => k.startsWith('paris-') && v.status === 'found').length;
  const romeCount = Object.keys(results).filter(k => k.startsWith('rome-')).length;
  const romeFound = Object.entries(results).filter(([k, v]) => k.startsWith('rome-') && v.status === 'found').length;
  const veniceCount = Object.keys(results).filter(k => k.startsWith('venice-')).length;
  const veniceFound = Object.entries(results).filter(([k, v]) => k.startsWith('venice-') && v.status === 'found').length;

  console.log('\n========================================');
  console.log('RESULTS SUMMARY');
  console.log('========================================');
  console.log(`Paris:  ${parisCount} restaurants — ${parisFound} found with hours, ${parisCount - parisFound} need manual check`);
  console.log(`Rome:   ${romeCount} restaurants — ${romeFound} found with hours, ${romeCount - romeFound} need manual check`);
  console.log(`Venice: ${veniceCount} restaurants — ${veniceFound} found with hours, ${veniceCount - veniceFound} need manual check`);
  console.log('');
  console.log(`Total:  ${summary.found} found | ${summary.notFound} not found | ${summary.noHours} no hours | ${summary.permanentlyClosed} closed | ${summary.errors} errors`);

  if (manualCheck.length > 0) {
    console.log('\nMANUAL CHECK NEEDED:');
    for (const item of manualCheck) {
      console.log(`  - ${item.id} (${item.name}) — ${item.reason}`);
    }
  }

  console.log(`\nResults saved to: ${outputPath}`);
  console.log('Next step: Review the output, then run: node scripts/apply-hours.js');
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
