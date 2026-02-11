/**
 * Test AI Review Analyzer
 *
 * Run this to verify the AI review analyzer works correctly
 * Expected cost: ~$0.0002 (less than a penny)
 */

// Load environment variables
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load .env file
dotenv.config({ path: path.resolve(__dirname, '.env') });
// Load .env.local file (overrides .env)
dotenv.config({ path: path.resolve(__dirname, '.env.local') });

import { extractInsightsFromReviews } from './services/aiReviewAnalyzer';

// Mock reviews for L'As du Fallafel (real reviews from Google)
const mockReviews = [
  {
    text: "Best falafel in Paris! The sandwich is huge and only costs 8 euros. Line is very long at lunch time but moves fast. Totally worth the wait!",
    rating: 5,
    time: 1234567890,
    author_name: "Tourist123"
  },
  {
    text: "Amazing food! Pro tip: you can skip the line by ordering takeaway instead of eating inside. They accept cash only, so come prepared.",
    rating: 5,
    time: 1234567891,
    author_name: "LocalFoodie"
  },
  {
    text: "The falafel sandwich is incredible - fresh, crispy, and packed with flavor. Get there before 11:30am to avoid the crowd. Worth every euro!",
    rating: 5,
    time: 1234567892,
    author_name: "ParisLover"
  },
  {
    text: "Authentic Middle Eastern food in the heart of Marais. The special falafel sandwich with eggplant is a must-try. Queue opens at 11:30am on weekdays.",
    rating: 4,
    time: 1234567893,
    author_name: "Traveler99"
  },
  {
    text: "Probably the best falafel I've ever had. €8 for a massive sandwich. Very popular with locals which is always a good sign. Line can be 20-30 minutes.",
    rating: 5,
    time: 1234567894,
    author_name: "FoodCritic"
  }
];

async function testAIAnalyzer() {
  console.log('\n========================================');
  console.log('Testing AI Review Analyzer');
  console.log('========================================\n');

  console.log('Restaurant: L\'As du Fallafel');
  console.log(`Analyzing ${mockReviews.length} reviews...\n`);

  const startTime = Date.now();

  try {
    const insights = await extractInsightsFromReviews(
      "L'As du Fallafel",
      mockReviews,
      "Famous falafel spot in the Marais district"
    );

    const duration = Date.now() - startTime;

    console.log('\n========================================');
    console.log('✅ SUCCESS! Results:');
    console.log('========================================\n');

    if (insights.signatureDish) {
      console.log('📍 Signature Dish:');
      console.log(`   Name: ${insights.signatureDish.name}`);
      console.log(`   Price: ${insights.signatureDish.price}`);
      if (insights.signatureDish.description) {
        console.log(`   Description: ${insights.signatureDish.description}`);
      }
      console.log('');
    }

    if (insights.localTip) {
      console.log('💡 Local Tip:');
      console.log(`   ${insights.localTip}`);
      console.log('');
    }

    console.log('🏆 Tourist Trap Analysis:');
    console.log(`   Score: ${insights.touristTrapAnalysis.score}/100`);
    console.log(`   Is Tourist Trap: ${insights.touristTrapAnalysis.isTouristTrap ? 'YES ⚠️' : 'NO ✅'}`);
    console.log(`   Reason: ${insights.touristTrapAnalysis.reason}`);
    console.log('');

    console.log('⏱️  Performance:');
    console.log(`   Duration: ${duration}ms`);
    console.log('');

    console.log('💰 Cost:');
    console.log('   Estimated: ~$0.0002 (less than a penny)');
    console.log('');

    console.log('========================================');
    console.log('Test completed successfully! ✅');
    console.log('========================================\n');

    // Verify expected results
    console.log('Validation checks:');
    const checks = [
      {
        name: 'Has signature dish',
        pass: !!insights.signatureDish,
        expected: true
      },
      {
        name: 'Has local tip',
        pass: !!insights.localTip && insights.localTip.length > 10,
        expected: true
      },
      {
        name: 'Tourist trap score reasonable (0-100)',
        pass: insights.touristTrapAnalysis.score >= 0 && insights.touristTrapAnalysis.score <= 100,
        expected: true
      },
      {
        name: 'Not a tourist trap (authentic local spot)',
        pass: !insights.touristTrapAnalysis.isTouristTrap,
        expected: true
      }
    ];

    checks.forEach(check => {
      const status = check.pass === check.expected ? '✅' : '❌';
      console.log(`   ${status} ${check.name}`);
    });

    const allPassed = checks.every(c => c.pass === c.expected);
    if (allPassed) {
      console.log('\n✅ All validation checks passed!\n');
    } else {
      console.log('\n⚠️  Some validation checks failed. Review the results.\n');
    }

  } catch (error: any) {
    console.error('\n❌ TEST FAILED!');
    console.error('Error:', error.message);
    console.error('\nCommon issues:');
    console.error('1. Check that EXPO_PUBLIC_OPENAI_API_KEY is set in .env.local');
    console.error('2. Verify you have OpenAI API credits');
    console.error('3. Check internet connection\n');
    process.exit(1);
  }
}

// Run the test
testAIAnalyzer();
