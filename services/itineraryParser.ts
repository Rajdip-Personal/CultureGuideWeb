import OpenAI from 'openai';
import { storageService } from './storageService';
import { ItineraryAttraction, TokenUsage } from '../types';

const openai = new OpenAI({
  apiKey: process.env.EXPO_PUBLIC_OPENAI_API_KEY,
  dangerouslyAllowBrowser: true // NOTE: For testing only! In production, API calls should go through a backend
});

// Token tracking constants
const TOKEN_LIMIT_PER_TRIP = 2_000_000; // 2M tokens
const TOKEN_WARNING_THRESHOLD = 1_500_000; // 75% usage

export async function parseItineraryWithAI(
  text: string,
  cityId: string
): Promise<{
  attractions: ItineraryAttraction[];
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

  // 2. Call OpenAI API
  console.log('[itineraryParser] Calling OpenAI API...');

  let response;
  let usage;
  let parsedText;

  try {
    response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are a travel itinerary parser. Parse user's free-form itinerary text into structured JSON.

Rules:
- Extract attraction names, timing, and duration
- Convert "Morning" → "9:00 AM", "Afternoon" → "2:00 PM", "Evening" → "6:00 PM"
- Duration in minutes (2 hours = 120, "couple hours" = 120)
- Keep "lunch break", "coffee break" as placeholders (set isPlaceholder: true)
- Normalize attraction names: "louvre" → "Louvre Museum", "notre dame" → "Notre-Dame Cathedral"
- Suggest realistic durations based on attraction type if not specified
- Only extract actual activities (skip travel time mentions unless explicit "walk to X")

Output JSON array:
[
  {
    "name": "Louvre Museum",
    "estimatedTime": "9:00 AM",
    "estimatedDuration": 180,
    "isPlaceholder": false,
    "notes": "original user text"
  }
]`
        },
        {
          role: 'user',
          content: `City: ${cityId}\n\nItinerary:\n${text}`
        }
      ],
      temperature: 0.3,
      max_tokens: 1000
    });

    console.log('[itineraryParser] OpenAI API call successful');
    console.log('[itineraryParser] Response received:', response);

    usage = response.usage!;
    parsedText = response.choices[0].message.content!;

    console.log('[itineraryParser] Token usage:', usage);
    console.log('[itineraryParser] Parsed text from AI:', parsedText);
  } catch (error: any) {
    console.error('[itineraryParser] OpenAI API call failed');
    console.error('[itineraryParser] Error type:', error.constructor?.name);
    console.error('[itineraryParser] Error message:', error.message);
    console.error('[itineraryParser] Full error:', error);
    throw new Error(`OpenAI API call failed: ${error.message}`);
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

  let parsed: any[];
  try {
    parsed = JSON.parse(cleanedText);
    console.log('[itineraryParser] JSON parsed successfully:', parsed);
  } catch (error: any) {
    console.error('[itineraryParser] JSON parsing failed');
    console.error('[itineraryParser] Raw AI response:', parsedText);
    console.error('[itineraryParser] Cleaned text:', cleanedText);
    console.error('[itineraryParser] Parse error:', error.message);
    throw new Error('Failed to parse itinerary. Please try rephrasing your input.');
  }

  console.log('[itineraryParser] Mapping parsed data to ItineraryAttraction objects...');
  const attractions: ItineraryAttraction[] = parsed.map((attr: any, idx: number) => ({
    id: `attr-${Date.now()}-${idx}`,
    name: attr.name,
    estimatedTime: attr.estimatedTime || '',
    estimatedDuration: attr.estimatedDuration || 60,
    isPlaceholder: attr.isPlaceholder || false,
    notes: attr.notes || text
  }));
  console.log('[itineraryParser] Created', attractions.length, 'attraction objects');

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
  return { attractions, tokenUsage: updatedUsage, warning };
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
