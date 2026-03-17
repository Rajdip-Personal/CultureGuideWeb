import { storageService } from './storageService';
import { ItineraryAttraction, TokenUsage, DailyItinerary } from '../types';
import { geocodeAttraction } from './geocodingService';

import { BACKEND_URL, API_KEY } from '../config/backend';

// Token tracking constants
const TOKEN_LIMIT_PER_TRIP = 2_000_000; // 2M tokens
const TOKEN_WARNING_THRESHOLD = 1_500_000; // 75% usage

export async function parseItineraryWithAI(
  text: string,
  cityId: string
): Promise<{
  attractions: ItineraryAttraction[];
  hotelLocation?: DailyItinerary['hotelLocation'];
  tokenUsage: TokenUsage;
  warning?: string;
}> {
  console.log('[itineraryParser] Starting parse for city:', cityId);
  console.log('[itineraryParser] Input text length:', text.length);

  // 1. Check current token usage
  const currentUsage = await getTokenUsage();
  console.log('[itineraryParser] Current token usage:', currentUsage);

  if (currentUsage.totalInputTokens + currentUsage.totalOutputTokens > TOKEN_LIMIT_PER_TRIP) {
    throw new Error('Token limit exceeded (2M tokens). Please wait for next trip or upgrade.');
  }

  // 2. Call Backend API (which proxies to OpenAI)
  console.log('[itineraryParser] Calling Backend API...');

  let usage;
  let parsedText;

  try {
    // Create AbortController with 60 second timeout for OpenAI API calls
    const controller = new AbortController();
    const startTime = Date.now();
    const timeoutId = setTimeout(() => {
      const elapsed = Date.now() - startTime;
      console.error(`[itineraryParser] TIMEOUT after ${elapsed}ms (60 second limit)`);
      controller.abort();
    }, 60000);

    console.log('[itineraryParser] BACKEND_URL =', BACKEND_URL);
    console.log('[itineraryParser] Sending request to backend...');
    const response = await fetch(`${BACKEND_URL}/api/ai/parse-itinerary`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': API_KEY,
      },
      body: JSON.stringify({
        itineraryText: text,
        cityName: cityId,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    const elapsed = Date.now() - startTime;
    console.log(`[itineraryParser] Response received in ${elapsed}ms`);

    if (!response.ok) {
      throw new Error(`Backend API error: ${response.statusText}`);
    }

    const data = await response.json();

    console.log('[itineraryParser] Backend API call successful');
    console.log('[itineraryParser] Response received:', data);

    // Backend returns the parsed content and usage
    parsedText = data.parsed;
    usage = data.usage || { prompt_tokens: 0, completion_tokens: 0 };

    console.log('[itineraryParser] Token usage:', usage);
    console.log('[itineraryParser] Parsed text from AI:', parsedText);
  } catch (error: any) {
    console.error('[itineraryParser] Backend API call failed');
    console.error('[itineraryParser] Error type:', error.constructor?.name);
    console.error('[itineraryParser] Error message:', error.message);
    console.error('[itineraryParser] Full error:', error);
    throw new Error(`Backend API call failed: ${error.message}`);
  }

  // 3. Parse AI response
  console.log('[itineraryParser] Parsing JSON response...');

  // Strip markdown code fences if present (OpenAI sometimes wraps JSON in ```json ... ```)
  let cleanedText = parsedText.trim();
  if (cleanedText.startsWith('```json')) {
    cleanedText = cleanedText.replace(/^```json\s*\n?/, '').replace(/\n?```\s*$/, '');
  } else if (cleanedText.startsWith('```')) {
    cleanedText = cleanedText.replace(/^```\s*\n?/, '').replace(/\n?```\s*$/, '');
  }

  console.log('[itineraryParser] Cleaned text:', cleanedText);

  let parsedData: any;
  try {
    parsedData = JSON.parse(cleanedText);
    console.log('[itineraryParser] JSON parsed successfully:', parsedData);
  } catch (error: any) {
    console.error('[itineraryParser] JSON parsing failed');
    console.error('[itineraryParser] Raw AI response:', parsedText);
    console.error('[itineraryParser] Cleaned text:', cleanedText);
    console.error('[itineraryParser] Parse error:', error.message);
    throw new Error('Failed to parse itinerary. Please try rephrasing your input.');
  }

  // Handle both array format and object format
  let parsed: any[];
  if (Array.isArray(parsedData)) {
    parsed = parsedData;
  } else if (parsedData.attractions && Array.isArray(parsedData.attractions)) {
    parsed = parsedData.attractions;
  } else if (parsedData.places && Array.isArray(parsedData.places)) {
    parsed = parsedData.places;
  } else {
    console.error('[itineraryParser] Unexpected format:', parsedData);
    throw new Error('AI returned unexpected format. Please try again.');
  }

  console.log('[itineraryParser] Mapping parsed data to ItineraryAttraction objects...');
  const attractions: ItineraryAttraction[] = parsed.map((attr: any, idx: number) => {
    // Extract duration - handle various formats
    let duration = 60; // default 1 hour
    if (attr.estimatedDuration) {
      duration = parseInt(attr.estimatedDuration);
      if (isNaN(duration) || duration <= 0) duration = 60;
    } else if (attr.duration) {
      duration = parseInt(attr.duration);
      if (isNaN(duration) || duration <= 0) duration = 60;
    }

    return {
      id: `attr-${Date.now()}-${idx}`,
      name: attr.name,
      estimatedTime: '', // Will be calculated in frontend by time calculator
      estimatedDuration: duration,
      isPlaceholder: attr.isPlaceholder || false,
      notes: attr.notes || text
    };
  });
  console.log('[itineraryParser] Created', attractions.length, 'attraction objects');

  // 3.5. Extract hotel if provided by AI
  let hotelLocation: DailyItinerary['hotelLocation'] = undefined;

  // Find hotel entry (marked with isHotel: true by AI)
  const hotelEntry = parsed.find((attr: any) => attr.isHotel === true);

  if (hotelEntry) {
    console.log('[itineraryParser] Hotel found:', hotelEntry.name);

    // Remove "Hotel: " prefix for display name
    const hotelDisplayName = hotelEntry.name.replace(/^Hotel:\s*/i, '').trim();
    // Keep "Hotel" in geocoding query to bias Google toward hotel results
    const hotelSearchQuery = `Hotel ${hotelDisplayName}`;
    console.log('[itineraryParser] Hotel geocoding query:', hotelSearchQuery);

    // Geocode hotel location
    const hotelCoords = await geocodeAttraction(hotelSearchQuery, cityId);

    if (hotelCoords) {
      hotelLocation = {
        name: hotelDisplayName,
        coordinates: hotelCoords,
        source: 'user_provided'
      };
      console.log('[itineraryParser] Hotel geocoded:', hotelDisplayName);
    }

    // Remove hotel from attractions list (it's not a visit destination)
    const hotelId = `attr-${Date.now()}-${parsed.indexOf(hotelEntry)}`;
    const attractionsWithoutHotel = attractions.filter(a => {
      // Filter by comparing names since hotel hasn't been added to attractions yet
      return !hotelEntry.name.includes(a.name) && a.name !== hotelEntry.name;
    });

    // Update attractions array only if we actually removed the hotel
    if (attractionsWithoutHotel.length < attractions.length) {
      attractions.length = 0;
      attractions.push(...attractionsWithoutHotel);
      console.log('[itineraryParser] Removed hotel from attractions list');
    }
  }

  // 4. Update token usage
  console.log('[itineraryParser] Updating token usage...');
  const updatedUsage = await updateTokenUsage(usage.prompt_tokens, usage.completion_tokens);
  console.log('[itineraryParser] Updated token usage:', updatedUsage);

  // 5. Generate warning if approaching limit
  let warning: string | undefined;
  const totalUsed = updatedUsage.totalInputTokens + updatedUsage.totalOutputTokens;

  if (totalUsed > TOKEN_WARNING_THRESHOLD) {
    const percentUsed = Math.round((totalUsed / TOKEN_LIMIT_PER_TRIP) * 100);
    warning = `⚠️ You've used ${percentUsed}% of your 2M token limit. ${Math.round(
      (TOKEN_LIMIT_PER_TRIP - totalUsed) / 1000
    )}K tokens remaining.`;
    console.log('[itineraryParser] Warning generated:', warning);
  }

  console.log('[itineraryParser] Parse complete, returning results');
  return { attractions, hotelLocation, tokenUsage: updatedUsage, warning };
}

// Token tracking helpers
async function getTokenUsage(): Promise<TokenUsage> {
  const usage = await storageService.getTokenUsage();

  // Reset if last reset was >30 days ago (new trip)
  if (usage && Date.now() - usage.lastReset > 30 * 24 * 60 * 60 * 1000) {
    return {
      totalInputTokens: 0,
      totalOutputTokens: 0,
      parseCount: 0,
      lastReset: Date.now()
    };
  }

  return (
    usage || {
      totalInputTokens: 0,
      totalOutputTokens: 0,
      parseCount: 0,
      lastReset: Date.now()
    }
  );
}

async function updateTokenUsage(inputTokens: number, outputTokens: number): Promise<TokenUsage> {
  const current = await getTokenUsage();

  const updated: TokenUsage = {
    totalInputTokens: current.totalInputTokens + inputTokens,
    totalOutputTokens: current.totalOutputTokens + outputTokens,
    parseCount: current.parseCount + 1,
    lastReset: current.lastReset
  };

  await storageService.saveTokenUsage(updated);
  return updated;
}

// Export for UI display
export async function getTokenUsageStats(): Promise<{
  used: number;
  limit: number;
  percentage: number;
  costEstimate: string;
}> {
  const usage = await getTokenUsage();
  const used = usage.totalInputTokens + usage.totalOutputTokens;
  const percentage = Math.round((used / TOKEN_LIMIT_PER_TRIP) * 100);

  // Cost calculation: $0.15/1M input + $0.60/1M output
  const inputCost = (usage.totalInputTokens / 1_000_000) * 0.15;
  const outputCost = (usage.totalOutputTokens / 1_000_000) * 0.6;
  const totalCost = inputCost + outputCost;

  return {
    used,
    limit: TOKEN_LIMIT_PER_TRIP,
    percentage,
    costEstimate: `$${totalCost.toFixed(4)}`
  };
}
