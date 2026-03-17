/**
 * AI Review Analyzer
 *
 * Extracts insights from restaurant reviews using OpenAI GPT-4o-mini
 * Cost: ~$0.02 per restaurant (500 tokens)
 */

import { BACKEND_URL, API_KEY } from '../config/backend';

export interface RestaurantInsights {
  signatureDish?: {
    name: string;
    price: string;
    description?: string;
  };
  localTip?: string;
  touristTrapAnalysis: {
    score: number; // 0-100
    isTouristTrap: boolean;
    reason: string;
  };
  extractedAt: number;
  source: 'manual' | 'ai' | 'cache';
}

interface GooglePlaceReview {
  text: string;
  rating: number;
  time: number;
  author_name: string;
}

/**
 * Extract insights from restaurant reviews using AI
 * Cost: ~$0.0002 per restaurant
 */
export async function extractInsightsFromReviews(
  restaurantName: string,
  reviews: GooglePlaceReview[],
  editorialSummary?: string
): Promise<RestaurantInsights> {

  console.log(`[AI Analyzer] Analyzing ${restaurantName} (${reviews.length} reviews)`);

  // Build prompt
  const prompt = `Analyze these restaurant reviews and extract actionable insights.

Restaurant: ${restaurantName}

${editorialSummary ? `Editorial Summary: ${editorialSummary}\n` : ''}

Reviews (most relevant):
${reviews.slice(0, 3).map((r, i) => `
Review ${i + 1} (${r.rating}★):
${r.text}
`).join('\n')}

Extract:
1. **Signature Dish**: The ONE dish mentioned most often that defines this restaurant. Include typical price if mentioned.
2. **Local Tip**: ONE practical tip (reservation strategy, timing, ordering advice). Be specific, not generic.
3. **Tourist Trap Score** (0-100):
   - 0-30: Authentic local spot
   - 31-60: Mixed (some tourist elements but good quality)
   - 61-100: Tourist trap (inflated prices, pushy service, low quality)

Return JSON only (no markdown):
{
  "signatureDish": {
    "name": "dish name",
    "price": "€X" or "unknown",
    "description": "brief description"
  },
  "localTip": "one practical tip",
  "touristTrapScore": 0-100,
  "reason": "why this score"
}`;

  try {
    // Call backend API proxy instead of OpenAI directly
    const response = await fetch(`${BACKEND_URL}/api/ai/analyze-review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': API_KEY,
      },
      body: JSON.stringify({
        reviewText: prompt,
      }),
    });

    if (!response.ok) {
      throw new Error(`Backend API error: ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.analysis;
    console.log('[AI Analyzer] Raw response:', content);

    // Strip markdown if present
    let cleanedContent = content.trim();
    if (cleanedContent.startsWith('```json')) {
      cleanedContent = cleanedContent.replace(/^```json\s*\n?/, '').replace(/\n?```\s*$/, '');
    } else if (cleanedContent.startsWith('```')) {
      cleanedContent = cleanedContent.replace(/^```\s*\n?/, '').replace(/\n?```\s*$/, '');
    }

    const parsed = JSON.parse(cleanedContent);

    const insights: RestaurantInsights = {
      signatureDish: parsed.signatureDish?.name !== 'unknown' && parsed.signatureDish?.name ? {
        name: parsed.signatureDish.name,
        price: parsed.signatureDish.price || 'unknown',
        description: parsed.signatureDish.description
      } : undefined,
      localTip: parsed.localTip,
      touristTrapAnalysis: {
        score: parsed.touristTrapScore,
        isTouristTrap: parsed.touristTrapScore > 70,
        reason: parsed.reason
      },
      extractedAt: Date.now(),
      source: 'ai'
    };

    console.log('[AI Analyzer] Extracted insights:', insights);
    return insights;

  } catch (error: any) {
    console.error('[AI Analyzer] Failed:', error.message);

    // Fallback to basic analysis
    return {
      localTip: 'Check reviews and make reservations in advance.',
      touristTrapAnalysis: {
        score: 50,
        isTouristTrap: false,
        reason: 'Unable to analyze reviews automatically.'
      },
      extractedAt: Date.now(),
      source: 'ai'
    };
  }
}

/**
 * Batch process multiple restaurants with parallel processing
 * Cost: ~$0.01 for 50 restaurants
 * Performance: 60-70% faster than sequential processing
 */
export async function batchExtractInsights(
  restaurants: Array<{ name: string; reviews: GooglePlaceReview[]; editorialSummary?: string }>
): Promise<RestaurantInsights[]> {

  console.log(`[AI Analyzer] Batch processing ${restaurants.length} restaurants with concurrency`);

  const BATCH_SIZE = 5; // Process 5 at a time
  const results: RestaurantInsights[] = [];

  // Split into batches and process each batch in parallel
  for (let i = 0; i < restaurants.length; i += BATCH_SIZE) {
    const batch = restaurants.slice(i, i + BATCH_SIZE);

    console.log(`[AI Analyzer] Processing batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(restaurants.length / BATCH_SIZE)}`);

    // Process batch in parallel using Promise.all
    const batchResults = await Promise.all(
      batch.map(restaurant =>
        extractInsightsFromReviews(
          restaurant.name,
          restaurant.reviews,
          restaurant.editorialSummary
        )
      )
    );

    results.push(...batchResults);

    // Small delay between batches (not between individual requests)
    if (i + BATCH_SIZE < restaurants.length) {
      await new Promise(resolve => setTimeout(resolve, 200));
    }
  }

  console.log(`[AI Analyzer] Batch complete. Processed ${results.length} restaurants`);
  return results;
}
