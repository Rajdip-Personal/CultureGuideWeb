/**
 * Test Route Generation and AI Components
 *
 * Tests route path generation and AI review extraction
 * without React Native dependencies (no caching layer)
 *
 * Expected cost: ~$0.0002 for AI test
 * Expected duration: ~5 seconds
 */

// Load environment variables
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(__dirname, '.env') });
dotenv.config({ path: path.resolve(__dirname, '.env.local') });

import { generateRoutePath } from './utils/routePathGenerator';
import { extractInsightsFromReviews } from './services/aiReviewAnalyzer';
import { ItineraryAttraction } from './types';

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

// Mock restaurant reviews
const mockReviews = [
  {
    text: "Excellent paella and fresh seafood! The chef's recommendation was spot on. Price was reasonable at €25 per person.",
    rating: 5,
    time: 1234567890,
    author_name: "FoodLover"
  },
  {
    text: "Make a reservation! We waited 45 minutes without one. The paella is amazing though, worth the wait.",
    rating: 4,
    time: 1234567891,
    author_name: "TravelBlogger"
  },
  {
    text: "Best paella in Barcelona. Get the seafood paella (€28) - it's huge and serves 2-3 people easily.",
    rating: 5,
    time: 1234567892,
    author_name: "LocalGuide"
  },
  {
    text: "Authentic Catalan restaurant. The paella mixta is their signature dish. Arrive at 1pm for lunch to avoid crowds.",
    rating: 5,
    time: 1234567893,
    author_name: "SpainTravel"
  },
  {
    text: "Tourist area but food is genuinely good. Not a tourist trap despite location near Rambla.",
    rating: 4,
    time: 1234567894,
    author_name: "Reviewer99"
  }
];

async function testComponents() {
  console.log('\n========================================');
  console.log('Testing Route Generation & AI Components');
  console.log('========================================\n');

  let allTestsPassed = true;

  try {
    // Test 1: Route Path Generation
    console.log('Test 1: Route Path Generation');
    console.log('------------------------------');

    const startTime1 = Date.now();
    const routePath = generateRoutePath(barcelonaAttractions);
    const duration1 = Date.now() - startTime1;

    console.log(`✅ Route generated successfully!`);
    console.log(`   Points: ${routePath.points.length}`);
    console.log(`   Total distance: ${(routePath.totalDistance / 1000).toFixed(2)} km`);
    console.log(`   Estimated duration: ${Math.round(routePath.estimatedDuration / 60)} min`);
    console.log(`   Generation time: ${duration1}ms\n`);

    // Validation
    if (routePath.points.length < 4) {
      console.error('❌ ERROR: Expected at least 4 route points');
      allTestsPassed = false;
    }
    if (routePath.totalDistance <= 0) {
      console.error('❌ ERROR: Total distance should be positive');
      allTestsPassed = false;
    }

    // Test 2: AI Review Extraction
    console.log('Test 2: AI Review Extraction');
    console.log('-----------------------------');
    console.log('Analyzing mock Barcelona restaurant reviews...\n');

    const startTime2 = Date.now();
    const insights = await extractInsightsFromReviews(
      'Can Culleretes',
      mockReviews,
      'Historic Catalan restaurant near La Rambla'
    );
    const duration2 = Date.now() - startTime2;

    console.log(`✅ Insights extracted successfully!`);
    console.log(`   Duration: ${(duration2 / 1000).toFixed(1)} seconds`);
    console.log(`   Estimated cost: $0.0002\n`);

    if (insights.signatureDish) {
      console.log('📍 Signature Dish:');
      console.log(`   Name: ${insights.signatureDish.name}`);
      console.log(`   Price: ${insights.signatureDish.price}`);
      if (insights.signatureDish.description) {
        console.log(`   Description: ${insights.signatureDish.description}`);
      }
      console.log('');
    } else {
      console.error('❌ ERROR: No signature dish extracted');
      allTestsPassed = false;
    }

    if (insights.localTip) {
      console.log('💡 Local Tip:');
      console.log(`   ${insights.localTip}`);
      console.log('');
    } else {
      console.error('❌ ERROR: No local tip extracted');
      allTestsPassed = false;
    }

    console.log('🏆 Tourist Trap Analysis:');
    console.log(`   Score: ${insights.touristTrapAnalysis.score}/100`);
    console.log(`   Is Tourist Trap: ${insights.touristTrapAnalysis.isTouristTrap ? 'YES ⚠️' : 'NO ✅'}`);
    console.log(`   Reason: ${insights.touristTrapAnalysis.reason}`);
    console.log('');

    // Validation checks
    const checks = [
      {
        name: 'Route generation works',
        pass: routePath.points.length >= 4 && routePath.totalDistance > 0,
        expected: true
      },
      {
        name: 'Route has realistic distance (>0.5km)',
        pass: routePath.totalDistance > 500,
        expected: true
      },
      {
        name: 'AI extracted signature dish',
        pass: !!insights.signatureDish && insights.signatureDish.name.length > 0,
        expected: true
      },
      {
        name: 'AI extracted local tip',
        pass: !!insights.localTip && insights.localTip.length > 10,
        expected: true
      },
      {
        name: 'Tourist trap score is valid (0-100)',
        pass: insights.touristTrapAnalysis.score >= 0 && insights.touristTrapAnalysis.score <= 100,
        expected: true
      },
      {
        name: 'Signature dish has price',
        pass: !!insights.signatureDish?.price && insights.signatureDish.price.length > 0,
        expected: true
      }
    ];

    console.log('========================================');
    console.log('Validation Checks');
    console.log('========================================\n');

    checks.forEach(check => {
      const status = check.pass === check.expected ? '✅' : '❌';
      console.log(`   ${status} ${check.name}`);
      if (check.pass !== check.expected) {
        allTestsPassed = false;
      }
    });

    console.log('\n========================================');
    console.log('Test Summary');
    console.log('========================================\n');

    if (allTestsPassed) {
      console.log('✅ All tests passed!');
      console.log('   Total cost: ~$0.0002');
      console.log('   Ready to proceed with full hybrid engine integration\n');
      console.log('Next Steps:');
      console.log('1. Test full hybrid engine with storage (requires React Native environment)');
      console.log('2. Complete manual curation for Paris restaurants');
      console.log('3. Integrate into restaurant screen UI\n');
    } else {
      console.log('❌ Some tests failed. Review errors above.\n');
      process.exit(1);
    }

  } catch (error: any) {
    console.error('\n❌ TEST FAILED!');
    console.error('Error:', error.message);
    console.error('\nStack trace:', error.stack);
    console.error('\nCommon issues:');
    console.error('1. Check that EXPO_PUBLIC_OPENAI_API_KEY is set');
    console.error('2. Verify you have OpenAI API credits');
    console.error('3. Check internet connection\n');
    process.exit(1);
  }
}

// Run the test
console.log('⏳ Starting component tests...');
console.log('Testing route generation and AI extraction (no React Native dependencies)\n');

testComponents();
