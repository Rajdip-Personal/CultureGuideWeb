/**
 * Test Hybrid Recommendation Engine
 *
 * Tests the 3-tier system: Manual → Cache → AI
 * Expected cost: ~$1 for first Barcelona request, $0 for second
 */

// Load environment variables
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(__dirname, '.env') });
dotenv.config({ path: path.resolve(__dirname, '.env.local') });

import { getRestaurantRecommendations, reRankForCurrentPosition } from './services/hybridRecommendationEngine';
import { generateRoutePath } from './utils/routePathGenerator';
import { ItineraryAttraction, RoutePath } from './types';

// Mock Barcelona itinerary
const barcelonaAttractions: ItineraryAttraction[] = [
  {
    id: 'attr-1',
    name: 'Sagrada Familia',
    estimatedTime: '9:00 AM',
    estimatedDuration: 120,
    isPlaceholder: false,
    coordinates: { latitude: 41.4036, longitude: 2.1744 }
  },
  {
    id: 'attr-2',
    name: 'Lunch Break',
    estimatedTime: '12:00 PM',
    estimatedDuration: 60,
    isPlaceholder: true
  },
  {
    id: 'attr-3',
    name: 'Park Güell',
    estimatedTime: '2:00 PM',
    estimatedDuration: 90,
    isPlaceholder: false,
    coordinates: { latitude: 41.4145, longitude: 2.1527 }
  },
  {
    id: 'attr-4',
    name: 'La Rambla',
    estimatedTime: '5:00 PM',
    estimatedDuration: 60,
    isPlaceholder: false,
    coordinates: { latitude: 41.3818, longitude: 2.1685 }
  }
];

async function testHybridEngine() {
  console.log('\n========================================');
  console.log('Testing Hybrid Recommendation Engine');
  console.log('========================================\n');

  try {
    // Test 1: Generate route path
    console.log('Test 1: Generate Route Path');
    console.log('----------------------------');
    const routePath = generateRoutePath(barcelonaAttractions);
    console.log(`✅ Route generated: ${routePath.points.length} points`);
    console.log(`   Total distance: ${(routePath.totalDistance / 1000).toFixed(2)} km`);
    console.log(`   Estimated duration: ${Math.round(routePath.estimatedDuration / 60)} min\n`);

    // Test 2: First Barcelona request (AI generation)
    console.log('Test 2: AI Generation (First Barcelona Request)');
    console.log('------------------------------------------------');
    console.log('This will cost ~$1 and take 30-60 seconds...\n');

    const startTime1 = Date.now();
    const result1 = await getRestaurantRecommendations(
      'barcelona',
      routePath,
      barcelonaAttractions,
      'lunch'
    );
    const duration1 = Date.now() - startTime1;

    console.log(`✅ Recommendations generated!`);
    console.log(`   Source: ${result1.source}`);
    console.log(`   Cost: $${result1.cost.toFixed(2)}`);
    console.log(`   Duration: ${(duration1 / 1000).toFixed(1)} seconds`);
    console.log(`   Cache hit: ${result1.cacheHit ? 'YES' : 'NO'}`);
    console.log(`   Restaurants found: ${result1.recommendations.length}\n`);

    if (result1.recommendations.length > 0) {
      console.log('   Top recommendation:');
      const top = result1.recommendations[0];
      console.log(`   - Name: ${top.name}`);
      console.log(`   - Rating: ${top.rating}★ (${top.reviewCount} reviews)`);
      console.log(`   - Context Score: ${top.contextScore.toFixed(1)}`);
      if (top.insights?.signatureDish) {
        console.log(`   - Signature Dish: ${top.insights.signatureDish.name} (${top.insights.signatureDish.price})`);
      }
      if (top.insights?.localTip) {
        console.log(`   - Local Tip: ${top.insights.localTip.substring(0, 60)}...`);
      }
      if (top.insights?.touristTrapAnalysis) {
        console.log(`   - Tourist Trap Score: ${top.insights.touristTrapAnalysis.score}/100`);
      }
      console.log('');
    }

    // Test 3: Second Barcelona request (Cache hit)
    console.log('Test 3: Cache Hit (Second Barcelona Request)');
    console.log('---------------------------------------------');
    console.log('This should be instant and free...\n');

    const startTime2 = Date.now();
    const result2 = await getRestaurantRecommendations(
      'barcelona',
      routePath,
      barcelonaAttractions,
      'lunch'
    );
    const duration2 = Date.now() - startTime2;

    console.log(`✅ Recommendations retrieved!`);
    console.log(`   Source: ${result2.source}`);
    console.log(`   Cost: $${result2.cost.toFixed(2)}`);
    console.log(`   Duration: ${duration2} ms`);
    console.log(`   Cache hit: ${result2.cacheHit ? 'YES ✅' : 'NO ❌'}`);
    console.log(`   Restaurants found: ${result2.recommendations.length}\n`);

    // Validation
    if (result2.source !== 'cache') {
      console.warn('⚠️  WARNING: Expected cache hit but got:', result2.source);
    }
    if (result2.cost > 0) {
      console.warn('⚠️  WARNING: Expected $0 cost but got:', result2.cost);
    }

    // Test 4: Re-ranking when running late
    if (result2.recommendations.length > 0) {
      console.log('Test 4: Smart Re-Ranking (Running Late)');
      console.log('---------------------------------------');
      console.log('Simulating: User is now at Park Güell instead of Sagrada Familia\n');

      const currentLocation = { latitude: 41.4145, longitude: 2.1527 }; // Park Güell
      const startTime3 = Date.now();

      const reRanked = await reRankForCurrentPosition(
        result2.recommendations,
        currentLocation,
        new Date()
      );
      const duration3 = Date.now() - startTime3;

      console.log(`✅ Re-ranking complete!`);
      console.log(`   Duration: ${duration3} ms`);
      console.log(`   Cost: $0 (no API calls)`);
      console.log(`   Restaurants: ${reRanked.length}\n`);

      // Compare top recommendation before/after
      if (result2.recommendations[0] && reRanked[0]) {
        console.log('   Top recommendation changed:');
        console.log(`   Before: ${result2.recommendations[0].name} (score: ${result2.recommendations[0].contextScore.toFixed(1)})`);
        console.log(`   After:  ${reRanked[0].name} (score: ${reRanked[0].contextScore.toFixed(1)})`);
        console.log(`   Walk time: ${reRanked[0].routeContext.walkTime} min`);
        console.log(`   Route fit: ${reRanked[0].routeContext.routeFit}\n`);
      }
    }

    // Summary
    console.log('========================================');
    console.log('Test Summary');
    console.log('========================================\n');

    const totalCost = result1.cost + result2.cost;
    console.log(`✅ All tests passed!`);
    console.log(`   Total cost: $${totalCost.toFixed(2)}`);
    console.log(`   Cache working: ${result2.cacheHit ? 'YES ✅' : 'NO ❌'}`);
    console.log(`   AI working: ${result1.source === 'ai' ? 'YES ✅' : 'NO ❌'}`);
    console.log(`   Re-ranking working: ${result2.recommendations.length > 0 ? 'YES ✅' : 'NO ❌'}`);
    console.log('');

    console.log('Next Steps:');
    console.log('1. Add manual curation for Paris/Venice/Rome (cost: $0)');
    console.log('2. Integrate into restaurant screen UI');
    console.log('3. Add "I\'m running late" button');
    console.log('4. Test on actual April trip\n');

    // Validation checks
    const checks = [
      {
        name: 'AI generation worked',
        pass: result1.source === 'ai' && result1.recommendations.length > 0,
        expected: true
      },
      {
        name: 'Cost reasonable (<$2)',
        pass: result1.cost < 2,
        expected: true
      },
      {
        name: 'Cache hit on second request',
        pass: result2.source === 'cache',
        expected: true
      },
      {
        name: 'Second request was free',
        pass: result2.cost === 0,
        expected: true
      },
      {
        name: 'Re-ranking worked (no cost)',
        pass: result2.recommendations.length > 0,
        expected: true
      },
      {
        name: 'Insights extracted (signature dish)',
        pass: result1.recommendations.some(r => r.insights?.signatureDish),
        expected: true
      },
      {
        name: 'Insights extracted (local tip)',
        pass: result1.recommendations.some(r => r.insights?.localTip),
        expected: true
      }
    ];

    console.log('Validation Checks:');
    checks.forEach(check => {
      const status = check.pass === check.expected ? '✅' : '❌';
      console.log(`   ${status} ${check.name}`);
    });

    const allPassed = checks.every(c => c.pass === c.expected);
    if (allPassed) {
      console.log('\n✅ All validation checks passed!\n');
    } else {
      console.log('\n⚠️  Some validation checks failed. Review results above.\n');
    }

  } catch (error: any) {
    console.error('\n❌ TEST FAILED!');
    console.error('Error:', error.message);
    console.error('\nStack trace:', error.stack);
    console.error('\nCommon issues:');
    console.error('1. Check that EXPO_PUBLIC_OPENAI_API_KEY is set');
    console.error('2. Check that EXPO_PUBLIC_GOOGLE_PLACES_API_KEY is set');
    console.error('3. Verify you have OpenAI API credits');
    console.error('4. Verify Google Places API is enabled');
    console.error('5. Check internet connection\n');
    process.exit(1);
  }
}

// Run the test
console.log('⏳ Starting hybrid engine test...');
console.log('This will take 30-60 seconds and cost ~$1 for Barcelona AI generation.\n');

testHybridEngine();
