/**
 * AI Review Analyzer
 *
 * Extracts insights from restaurant reviews using OpenAI GPT-4o-mini
 * Cost: ~$0.02 per restaurant (500 tokens)
 */

import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.EXPO_PUBLIC_OPENAI_API_KEY,
  dangerouslyAllowBrowser: true // For testing - remove in production
});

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
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a travel expert analyzing restaurant reviews. Be concise and practical. Extract real insights, not generic advice. Return JSON only.'
        },
        { role: 'user', content: prompt }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3,
      max_tokens: 500
    });

    const content = response.choices[0].message.content!;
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
 * Batch process multiple restaurants
 * Cost: ~$0.01 for 50 restaurants
 */
export async function batchExtractInsights(
  restaurants: Array<{ name: string; reviews: GooglePlaceReview[]; editorialSummary?: string }>
): Promise<RestaurantInsights[]> {
  const results: RestaurantInsights[] = [];

  console.log(`[AI Analyzer] Batch processing ${restaurants.length} restaurants`);

  for (const restaurant of restaurants) {
    const insights = await extractInsightsFromReviews(
      restaurant.name,
      restaurant.reviews,
      restaurant.editorialSummary
    );
    results.push(insights);

    // Rate limiting: 100ms between requests
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  console.log(`[AI Analyzer] Batch complete. Processed ${results.length} restaurants`);
  return results;
}
