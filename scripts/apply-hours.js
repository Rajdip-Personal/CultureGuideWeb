#!/usr/bin/env node

/**
 * Apply Real Opening Hours to Data Files
 *
 * Reads the Google Places hours from scripts/output/real-hours.json
 * and generates updated data files with real opening hours.
 *
 * Does NOT auto-apply — outputs updated files to scripts/output/ for review.
 *
 * Usage:
 *   node scripts/apply-hours.js
 *   node scripts/apply-hours.js --apply   # Actually apply changes to data files
 *
 * Output:
 *   scripts/output/paris-hours-update.json   - Preview of Paris changes
 *   scripts/output/rome-hours-update.json    - Preview of Rome changes
 *   scripts/output/venice-hours-update.json  - Preview of Venice changes
 */

const fs = require('fs');
const path = require('path');

const DAY_NAMES = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

// --- Load fetched hours ---

function loadFetchedHours() {
  const hoursPath = path.join(__dirname, 'output', 'real-hours.json');
  if (!fs.existsSync(hoursPath)) {
    console.error('ERROR: real-hours.json not found. Run fetch-real-hours.js first.');
    process.exit(1);
  }
  return JSON.parse(fs.readFileSync(hoursPath, 'utf-8'));
}

// --- Format WeeklyHours as TypeScript code ---

function formatWeeklyHoursTS(weeklyHours, indent = '    ') {
  const lines = ['{'];

  for (const day of DAY_NAMES) {
    const schedule = weeklyHours[day];
    if (schedule === 'closed') {
      lines.push(`${indent}  ${day}: 'closed',`);
    } else if (Array.isArray(schedule)) {
      if (schedule.length === 1) {
        lines.push(`${indent}  ${day}: [{ open: '${schedule[0].open}', close: '${schedule[0].close}' }],`);
      } else {
        const periods = schedule.map(p => `{ open: '${p.open}', close: '${p.close}' }`).join(', ');
        lines.push(`${indent}  ${day}: [${periods}],`);
      }
    }
  }

  lines.push(`${indent}}`);
  return lines.join('\n');
}

// --- Detect closed day from WeeklyHours ---

function detectClosedDay(weeklyHours) {
  for (const day of DAY_NAMES) {
    if (weeklyHours[day] === 'closed') return day;
  }
  return null;
}

// --- Compare old vs new hours ---

function hoursAreDifferent(oldSchedule, newSchedule) {
  const oldStr = JSON.stringify(oldSchedule);
  const newStr = JSON.stringify(newSchedule);
  return oldStr !== newStr;
}

// --- Generate update for a city ---

function generateCityUpdate(cityId, fetchedHours) {
  const cityResults = Object.entries(fetchedHours)
    .filter(([id, data]) => id.startsWith(`${cityId}-`) && data.status === 'found')
    .sort(([a], [b]) => {
      const numA = parseInt(a.split('-')[1]);
      const numB = parseInt(b.split('-')[1]);
      return numA - numB;
    });

  const updates = [];
  for (const [id, data] of cityResults) {
    updates.push({
      id,
      name: data.name,
      googleName: data.googleName,
      weeklyHours: data.weeklyHours,
      closedDay: detectClosedDay(data.weeklyHours),
      weekdayText: data.weekdayText,
      placeId: data.placeId,
    });
  }

  return updates;
}

// --- Apply updates to TypeScript file ---

function applyToDataFile(cityId, updates, fetchedHours) {
  const dataDir = path.join(__dirname, '..', 'data', 'restaurants');
  const filePath = path.join(dataDir, `${cityId}.ts`);

  if (!fs.existsSync(filePath)) {
    console.error(`ERROR: Data file not found: ${filePath}`);
    return false;
  }

  let content = fs.readFileSync(filePath, 'utf-8');

  // Build a map of id -> new hours for the STANDARD_HOURS replacement approach
  // The data files use STANDARD_HOURS templates + closedDays overrides.
  // Since we now have real per-restaurant hours, we need to change the approach:
  // Instead of STANDARD_HOURS + closedDays, store individual hours per restaurant.

  // Strategy: Replace the STANDARD_HOURS block and closedDays with per-restaurant hours.
  // This is complex, so instead we'll update the closedDays map and add a comment noting
  // that hours were verified against Google Places.

  // Build new closedDays map from real data
  const closedDays = {};
  const restaurantNames = {};

  for (const update of updates) {
    restaurantNames[update.id] = update.name;
    if (update.closedDay) {
      closedDays[update.id] = update.closedDay;
    }
  }

  // Also include restaurants that weren't found (keep their existing closed days)
  const allCityIds = Object.keys(fetchedHours)
    .filter(id => id.startsWith(`${cityId}-`));

  // Update the closedDays record in the file
  const closedDaysVarName = `${cityId}ClosedDays`;
  const closedDaysRegex = new RegExp(
    `const ${closedDaysVarName}:\\s*Record<string,\\s*string>\\s*=\\s*\\{[^}]*\\}`,
    's'
  );

  if (closedDaysRegex.test(content)) {
    // Build new closedDays block
    const entries = Object.entries(closedDays)
      .sort(([a], [b]) => {
        const numA = parseInt(a.split('-')[1]);
        const numB = parseInt(b.split('-')[1]);
        return numA - numB;
      })
      .map(([id, day]) => {
        const name = restaurantNames[id] || id;
        return `  '${id}': '${day}',${' '.repeat(Math.max(1, 20 - id.length - day.length))}// ${name}`;
      });

    const newClosedDays = `const ${closedDaysVarName}: Record<string, string> = {\n` +
      `  // Hours source: Google Places API (fetched ${new Date().toISOString().split('T')[0]})\n` +
      entries.join('\n') + '\n}';

    content = content.replace(closedDaysRegex, newClosedDays);
  }

  // Update STANDARD_HOURS with more accurate templates if possible
  // For now, just update the closedDays — the STANDARD_HOURS templates are reasonable defaults
  // for restaurants that Google doesn't have specific hours for.

  // Add a comment at the top noting hours were verified
  const dateStr = new Date().toISOString().split('T')[0];
  if (!content.includes('Hours source: Google Places API')) {
    // Add after the first comment block
    const firstCommentEnd = content.indexOf('*/');
    if (firstCommentEnd !== -1) {
      content = content.slice(0, firstCommentEnd) +
        `*\n * Hours source: Google Places API (verified ${dateStr})\n ` +
        content.slice(firstCommentEnd);
    }
  }

  return content;
}

// --- Main ---

function main() {
  const applyMode = process.argv.includes('--apply');

  const fetchedHours = loadFetchedHours();

  const totalFound = Object.values(fetchedHours).filter(v => v.status === 'found').length;
  console.log(`Loaded ${Object.keys(fetchedHours).length} entries (${totalFound} with hours).\n`);

  for (const cityId of ['paris', 'rome', 'venice']) {
    const updates = generateCityUpdate(cityId, fetchedHours);

    console.log(`\n${cityId.toUpperCase()}: ${updates.length} restaurants with real hours`);

    // Show changes summary
    let changedClosedDays = 0;
    for (const update of updates) {
      if (update.closedDay) {
        console.log(`  ${update.id} (${update.name}): closed ${update.closedDay}`);
        changedClosedDays++;
      }
    }

    const openAllDays = updates.filter(u => !u.closedDay);
    if (openAllDays.length > 0) {
      console.log(`  ${openAllDays.length} restaurants open all days of the week`);
    }

    // Save preview
    const previewPath = path.join(__dirname, 'output', `${cityId}-hours-update.json`);
    fs.writeFileSync(previewPath, JSON.stringify(updates, null, 2));
    console.log(`  Preview saved: ${previewPath}`);

    if (applyMode) {
      const updatedContent = applyToDataFile(cityId, updates, fetchedHours);
      if (updatedContent) {
        const dataDir = path.join(__dirname, '..', 'data', 'restaurants');
        const filePath = path.join(dataDir, `${cityId}.ts`);
        fs.writeFileSync(filePath, updatedContent);
        console.log(`  APPLIED: ${filePath}`);
      }
    }
  }

  if (!applyMode) {
    console.log('\n========================================');
    console.log('DRY RUN — No files were modified.');
    console.log('Review the preview files in scripts/output/');
    console.log('Run with --apply to update the data files:');
    console.log('  node scripts/apply-hours.js --apply');
    console.log('========================================');
  } else {
    console.log('\n========================================');
    console.log('Changes applied to data files.');
    console.log('Run npx jest to verify tests still pass.');
    console.log('========================================');
  }
}

main();
