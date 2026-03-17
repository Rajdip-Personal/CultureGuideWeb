import { getScoreExplanation, getRecommendationSummary, getScoreColor, getScoreLabel } from '../../utils/scoreExplanations';
import { EnhancedRestaurant } from '../../types';

function makeRestaurant(overrides: Partial<EnhancedRestaurant> = {}): EnhancedRestaurant {
  return {
    id: 'test-1',
    name: 'Test Restaurant',
    address: '123 Test St',
    cityId: 'paris',
    coordinates: { latitude: 48.85, longitude: 2.35 },
    rating: 4.3,
    reviewCount: 500,
    priceLevel: 2,
    cuisineTypes: ['Italian'],
    isOpenNow: true,
    famousFor: [],
    safeDishes: { vegetarian: [], vegan: [], glutenFree: [], dairyFree: [], nutFree: [], noBeef: [], halal: [], kosher: [] },
    mealType: 'lunch',
    contextScore: 70,
    routeContext: {
      position: 'between',
      nearbyAttraction: 'Louvre',
      walkTime: 5,
      routeFit: 'Along your route'
    },
    insights: {
      signatureDish: { name: 'Pasta', price: '€15' },
      localTip: 'Great place',
      touristTrapAnalysis: { score: 30, isTouristTrap: false, reason: '' },
      extractedAt: Date.now(),
      source: 'manual'
    },
    ...overrides,
  } as EnhancedRestaurant;
}

describe('getScoreExplanation', () => {
  describe('quality', () => {
    test('excellent score (>=23)', () => {
      const r = makeRestaurant({ rating: 4.8, reviewCount: 2000 });
      const result = getScoreExplanation('quality', 23, r);
      expect(result).toContain('Excellent');
      expect(result).toContain('4.8');
    });

    test('very good score (>=20)', () => {
      const r = makeRestaurant({ rating: 4.5, reviewCount: 800 });
      expect(getScoreExplanation('quality', 21, r)).toContain('Very good');
    });

    test('good score (>=16)', () => {
      const r = makeRestaurant({ rating: 4.2, reviewCount: 300 });
      expect(getScoreExplanation('quality', 17, r)).toContain('Good');
    });

    test('above average score (>=12)', () => {
      const r = makeRestaurant({ rating: 3.8, reviewCount: 100 });
      expect(getScoreExplanation('quality', 13, r)).toContain('Above average');
    });

    test('low score (<12)', () => {
      const r = makeRestaurant({ rating: 3.2, reviewCount: 20 });
      const result = getScoreExplanation('quality', 8, r);
      expect(result).toContain('3.2');
      expect(result).not.toContain('Excellent');
    });
  });

  describe('authenticity', () => {
    test('hidden gem (trap score < 20)', () => {
      const r = makeRestaurant();
      (r.insights as any).touristTrapAnalysis.score = 15;
      expect(getScoreExplanation('authenticity', 17, r)).toContain('hidden gem');
    });

    test('tourist trap (trap score >= 80)', () => {
      const r = makeRestaurant();
      (r.insights as any).touristTrapAnalysis.score = 85;
      expect(getScoreExplanation('authenticity', 3, r)).toContain('Tourist trap');
    });
  });

  describe('convenience', () => {
    test('very close (walkTime <= 2)', () => {
      const r = makeRestaurant();
      r.routeContext.walkTime = 1;
      expect(getScoreExplanation('convenience', 40, r)).toContain('Very close');
    });

    test('far (walkTime > 15)', () => {
      const r = makeRestaurant();
      r.routeContext.walkTime = 20;
      expect(getScoreExplanation('convenience', 5, r)).toContain('Far');
    });
  });

  describe('timing', () => {
    test('no meal type returns not available', () => {
      const r = makeRestaurant({ mealType: undefined });
      expect(getScoreExplanation('timing', 0, r)).toContain('not available');
    });

    test('perfect timing (score >= 12)', () => {
      const r = makeRestaurant({ mealType: 'lunch' as any });
      expect(getScoreExplanation('timing', 13, r)).toContain('Perfect timing');
    });

    test('poor timing (score < 4)', () => {
      const r = makeRestaurant({ mealType: 'dinner' as any });
      expect(getScoreExplanation('timing', 2, r)).toContain('Poor timing');
    });
  });

  describe('curation', () => {
    test('manual source', () => {
      const r = makeRestaurant();
      expect(getScoreExplanation('curation', 5, r)).toContain('Manually curated');
    });

    test('ai source', () => {
      const r = makeRestaurant();
      (r.insights as any).source = 'ai';
      expect(getScoreExplanation('curation', 2, r)).toContain('AI-generated');
    });

    test('cache source', () => {
      const r = makeRestaurant();
      (r.insights as any).source = 'cache';
      expect(getScoreExplanation('curation', 3, r)).toContain('Verified');
    });
  });

  test('unknown category returns fallback', () => {
    const r = makeRestaurant();
    expect(getScoreExplanation('unknown' as any, 0, r)).toContain('not available');
  });
});

describe('getRecommendationSummary', () => {
  test('no strengths returns generic message', () => {
    const r = makeRestaurant();
    const result = getRecommendationSummary(r, { quality: 10, authenticity: 10, convenience: 10, timing: 5, curation: 0 });
    expect(result).toBe('Recommended based on your itinerary');
  });

  test('single strength', () => {
    const r = makeRestaurant();
    const result = getRecommendationSummary(r, { quality: 27, authenticity: 10, convenience: 10, timing: 5, curation: 0 });
    expect(result).toContain('excellent ratings');
  });

  test('two strengths', () => {
    const r = makeRestaurant();
    const result = getRecommendationSummary(r, { quality: 27, authenticity: 21, convenience: 10, timing: 5, curation: 0 });
    expect(result).toContain('excellent ratings');
    expect(result).toContain('and');
    expect(result).toContain('authentic local spot');
  });

  test('three or more strengths shows top 2 and more', () => {
    const r = makeRestaurant();
    const result = getRecommendationSummary(r, { quality: 27, authenticity: 21, convenience: 25, timing: 13, curation: 5 });
    expect(result).toContain('and more');
  });
});

describe('getScoreColor', () => {
  test('excellent (>=90%) returns green', () => {
    expect(getScoreColor(95, 100)).toBe('#34C759');
  });

  test('very good (>=75%) returns blue', () => {
    expect(getScoreColor(80, 100)).toBe('#007AFF');
  });

  test('good (>=60%) returns yellow', () => {
    expect(getScoreColor(65, 100)).toBe('#FFB800');
  });

  test('fair (>=40%) returns orange', () => {
    expect(getScoreColor(45, 100)).toBe('#FF9500');
  });

  test('poor (<40%) returns red', () => {
    expect(getScoreColor(20, 100)).toBe('#FF3B30');
  });
});

describe('getScoreLabel', () => {
  test('excellent match (>=90)', () => {
    expect(getScoreLabel(95)).toBe('Excellent Match');
  });

  test('great match (>=80)', () => {
    expect(getScoreLabel(85)).toBe('Great Match');
  });

  test('good match (>=70)', () => {
    expect(getScoreLabel(75)).toBe('Good Match');
  });

  test('decent match (>=60)', () => {
    expect(getScoreLabel(65)).toBe('Decent Match');
  });

  test('fair match (>=50)', () => {
    expect(getScoreLabel(55)).toBe('Fair Match');
  });

  test('acceptable (<50)', () => {
    expect(getScoreLabel(40)).toBe('Acceptable');
  });
});
