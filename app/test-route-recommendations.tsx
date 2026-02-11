/**
 * Route & Recommendations Test Screen
 *
 * Tests Phase 3 implementation:
 * - Route path generation (300m intervals)
 * - Restaurant search along route
 * - Tourist trap detection
 * - Context-aware ranking
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { storageService } from '../services/storageService';
import { searchRestaurantsAlongRoute } from '../services/restaurantApiService';
import { generateRoutePath } from '../utils/routePathGenerator';
import { analyzeRestaurants, getTouristTrapStats } from '../utils/touristTrapDetector';
import { rankRestaurantsForDay } from '../utils/recommendationRanker';
import { DailyItinerary } from '../types';

export default function TestRouteRecommendationsScreen() {
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<string>('');
  const [result, setResult] = useState<any>(null);

  async function runFullTest() {
    setLoading(true);
    setResult(null);

    try {
      // Step 1: Load saved itinerary
      setStep('Loading itinerary...');
      await delay(500);

      const today = new Date().toISOString().split('T')[0];
      let itinerary = await storageService.getItinerary(today, 'paris');

      // Fallback: Try to load any itinerary
      if (!itinerary) {
        const allItineraries = await storageService.getAllItineraries('paris');
        itinerary = allItineraries[0];
      }

      if (!itinerary) {
        Alert.alert(
          'No Itinerary',
          'Please create an itinerary first using /cities/paris/itinerary'
        );
        setLoading(false);
        return;
      }

      console.log('✅ Step 1: Loaded itinerary:', itinerary.id);
      console.log('  Attractions:', itinerary.attractions.length);

      // Step 2: Generate route path
      setStep('Generating route path...');
      await delay(500);

      const routePath = generateRoutePath(itinerary.attractions);

      console.log('✅ Step 2: Generated route path');
      console.log('  Route points:', routePath.points.length);
      console.log('  Total distance:', routePath.totalDistance, 'meters');
      console.log('  Est. duration:', routePath.estimatedDuration, 'minutes');

      // Step 3: Search restaurants along route
      setStep('Searching restaurants along route...');
      await delay(500);

      const restaurants = await searchRestaurantsAlongRoute(
        routePath,
        'paris',
        300 // 300m search radius
      );

      console.log('✅ Step 3: Found restaurants');
      console.log('  Total restaurants:', restaurants.length);

      // Step 4: Analyze tourist traps
      setStep('Analyzing tourist traps...');
      await delay(500);

      const analyzed = analyzeRestaurants(restaurants, 'paris');
      const stats = getTouristTrapStats(analyzed);

      console.log('✅ Step 4: Tourist trap analysis complete');
      console.log('  Authentic:', stats.authentic);
      console.log('  Tourist traps:', stats.touristTraps);
      console.log('  Average score:', stats.averageScore);

      // Step 5: Rank restaurants for meals
      setStep('Ranking restaurants by meal...');
      await delay(500);

      const recommendations = rankRestaurantsForDay(
        restaurants,
        routePath,
        itinerary.attractions,
        'paris'
      );

      console.log('✅ Step 5: Ranked recommendations');
      console.log('  Breakfast:', recommendations.breakfast.length);
      console.log('  Lunch:', recommendations.lunch.length);
      console.log('  Dinner:', recommendations.dinner.length);

      // Display results
      setResult({
        itinerary: {
          date: itinerary.date,
          attractionCount: itinerary.attractions.length,
          attractions: itinerary.attractions.map(a => a.name)
        },
        routePath: {
          totalPoints: routePath.points.length,
          totalDistance: Math.round(routePath.totalDistance),
          estimatedDuration: routePath.estimatedDuration,
          breakdown: {
            startPoint: 1,
            attractions: itinerary.attractions.filter(a => a.coordinates && !a.isPlaceholder).length - 1,
            transitPoints: routePath.points.filter(p => p.type === 'transit').length,
            endPoint: 1
          }
        },
        restaurants: {
          total: restaurants.length,
          analyzed: analyzed.length
        },
        touristTraps: stats,
        recommendations: {
          breakfast: recommendations.breakfast.map(r => ({
            name: r.name,
            rating: r.rating,
            score: r.contextScore,
            touristTrapScore: r.touristTrapScore,
            routeFit: r.routeContext.routeFit
          })),
          lunch: recommendations.lunch.map(r => ({
            name: r.name,
            rating: r.rating,
            score: r.contextScore,
            touristTrapScore: r.touristTrapScore,
            routeFit: r.routeContext.routeFit
          })),
          dinner: recommendations.dinner.map(r => ({
            name: r.name,
            rating: r.rating,
            score: r.contextScore,
            touristTrapScore: r.touristTrapScore,
            routeFit: r.routeContext.routeFit
          }))
        }
      });

      setStep('✅ Test complete!');
      Alert.alert('Success!', 'All Phase 3 components tested successfully');
    } catch (error: any) {
      console.error('Test failed:', error);
      Alert.alert('Test Failed', error.message || 'Unknown error');
      setResult({ error: error.message, stack: error.stack });
    } finally {
      setLoading(false);
    }
  }

  async function testRoutePathOnly() {
    setLoading(true);
    setResult(null);

    try {
      setStep('Loading itinerary...');
      const today = new Date().toISOString().split('T')[0];
      let itinerary = await storageService.getItinerary(today, 'paris');

      if (!itinerary) {
        const allItineraries = await storageService.getAllItineraries('paris');
        itinerary = allItineraries[0];
      }

      if (!itinerary) {
        Alert.alert('No Itinerary', 'Please create an itinerary first');
        setLoading(false);
        return;
      }

      setStep('Generating route path...');
      const routePath = generateRoutePath(itinerary.attractions);

      setResult({
        routePath: {
          totalPoints: routePath.points.length,
          totalDistance: Math.round(routePath.totalDistance),
          estimatedDuration: routePath.estimatedDuration,
          points: routePath.points.map(p => ({
            type: p.type,
            attractionId: p.attractionId,
            coordinates: p.coordinates,
            time: p.estimatedTime
          }))
        }
      });

      setStep('✅ Route path generated!');
    } catch (error: any) {
      console.error('Test failed:', error);
      Alert.alert('Test Failed', error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <Text style={styles.title}>🧪 Phase 3 Test Suite</Text>
        <Text style={styles.subtitle}>
          Tests route generation, restaurant search, tourist trap detection, and ranking
        </Text>

        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[styles.button, styles.primaryButton]}
            onPress={runFullTest}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Run Full Test</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.button}
            onPress={testRoutePathOnly}
            disabled={loading}
          >
            <Text style={styles.buttonText}>Test Route Only</Text>
          </TouchableOpacity>
        </View>

        {step && (
          <View style={styles.stepBox}>
            <Text style={styles.stepText}>{step}</Text>
          </View>
        )}

        {result && (
          <View style={styles.resultBox}>
            <Text style={styles.resultTitle}>📊 Test Results</Text>

            {result.error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>❌ Error: {result.error}</Text>
              </View>
            )}

            {result.itinerary && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>1️⃣ Itinerary</Text>
                <Text style={styles.text}>Date: {result.itinerary.date}</Text>
                <Text style={styles.text}>Attractions: {result.itinerary.attractionCount}</Text>
                {result.itinerary.attractions.map((name: string, idx: number) => (
                  <Text key={idx} style={styles.listItem}>  • {name}</Text>
                ))}
              </View>
            )}

            {result.routePath && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>2️⃣ Route Path</Text>
                <Text style={styles.text}>Total Points: {result.routePath.totalPoints}</Text>
                <Text style={styles.text}>Distance: {result.routePath.totalDistance}m ({(result.routePath.totalDistance / 1000).toFixed(2)}km)</Text>
                <Text style={styles.text}>Duration: {result.routePath.estimatedDuration} min (~{Math.round(result.routePath.estimatedDuration / 60)}h)</Text>
                {result.routePath.breakdown && (
                  <View style={styles.breakdown}>
                    <Text style={styles.listItem}>  • Start: 1 point</Text>
                    <Text style={styles.listItem}>  • Attractions: {result.routePath.breakdown.attractions} points</Text>
                    <Text style={styles.listItem}>  • Transit: {result.routePath.breakdown.transitPoints} points (every 300m)</Text>
                    <Text style={styles.listItem}>  • End: 1 point</Text>
                  </View>
                )}
                {result.routePath.points && (
                  <View style={styles.pointsPreview}>
                    <Text style={styles.hint}>First 5 points:</Text>
                    {result.routePath.points.slice(0, 5).map((p: any, idx: number) => (
                      <Text key={idx} style={styles.pointText}>
                        {idx + 1}. {p.type} - {p.coordinates.latitude.toFixed(4)}, {p.coordinates.longitude.toFixed(4)}
                      </Text>
                    ))}
                  </View>
                )}
              </View>
            )}

            {result.restaurants && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>3️⃣ Restaurant Search</Text>
                <Text style={styles.text}>Found: {result.restaurants.total} restaurants</Text>
                <Text style={styles.text}>Analyzed: {result.restaurants.analyzed}</Text>
              </View>
            )}

            {result.touristTraps && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>4️⃣ Tourist Trap Analysis</Text>
                <Text style={styles.successText}>✅ Authentic: {result.touristTraps.authentic}</Text>
                <Text style={styles.warningText}>⚠️ Tourist Traps: {result.touristTraps.touristTraps}</Text>
                <Text style={styles.text}>Average Score: {result.touristTraps.averageScore}/100</Text>
                <View style={styles.distribution}>
                  <Text style={styles.hint}>Score Distribution:</Text>
                  {Object.entries(result.touristTraps.scoreDistribution).map(([range, count]) => (
                    <Text key={range} style={styles.listItem}>  {range}: {count as number}</Text>
                  ))}
                </View>
              </View>
            )}

            {result.recommendations && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>5️⃣ Meal Recommendations</Text>

                {result.recommendations.lunch.length > 0 && (
                  <View style={styles.mealSection}>
                    <Text style={styles.mealTitle}>🍽️ Lunch ({result.recommendations.lunch.length})</Text>
                    {result.recommendations.lunch.map((rec: any, idx: number) => (
                      <View key={idx} style={styles.recCard}>
                        <Text style={styles.recName}>{idx + 1}. {rec.name}</Text>
                        <Text style={styles.recText}>Rating: {rec.rating}★ | Context Score: {rec.score}/100</Text>
                        <Text style={styles.recText}>Tourist Trap Score: {rec.touristTrapScore}/100</Text>
                        <Text style={styles.recFit}>📍 {rec.routeFit}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {result.recommendations.dinner.length > 0 && (
                  <View style={styles.mealSection}>
                    <Text style={styles.mealTitle}>🌙 Dinner ({result.recommendations.dinner.length})</Text>
                    {result.recommendations.dinner.map((rec: any, idx: number) => (
                      <View key={idx} style={styles.recCard}>
                        <Text style={styles.recName}>{idx + 1}. {rec.name}</Text>
                        <Text style={styles.recText}>Rating: {rec.rating}★ | Context Score: {rec.score}/100</Text>
                        <Text style={styles.recText}>Tourist Trap Score: {rec.touristTrapScore}/100</Text>
                        <Text style={styles.recFit}>📍 {rec.routeFit}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}
          </View>
        )}

        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>ℹ️ How to Test</Text>
          <Text style={styles.infoText}>
            1. Create an itinerary first at /cities/paris/itinerary{'\n'}
            2. Click "Run Full Test" to test all Phase 3 features{'\n'}
            3. Check console logs for detailed output{'\n'}
            4. Results show route generation, restaurant search, tourist trap filtering, and meal rankings
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5'
  },
  scrollView: {
    flex: 1,
    padding: 16
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333'
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    lineHeight: 20
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20
  },
  button: {
    flex: 1,
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44
  },
  primaryButton: {
    backgroundColor: '#34C759'
  },
  buttonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600'
  },
  stepBox: {
    backgroundColor: '#E3F2FD',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16
  },
  stepText: {
    fontSize: 14,
    color: '#1976D2',
    fontWeight: '500'
  },
  resultBox: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#ddd'
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#333'
  },
  section: {
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    color: '#333'
  },
  text: {
    fontSize: 14,
    color: '#555',
    marginBottom: 4
  },
  listItem: {
    fontSize: 13,
    color: '#666',
    marginBottom: 2
  },
  successText: {
    fontSize: 14,
    color: '#2E7D32',
    marginBottom: 4,
    fontWeight: '500'
  },
  warningText: {
    fontSize: 14,
    color: '#F57C00',
    marginBottom: 4,
    fontWeight: '500'
  },
  errorBox: {
    backgroundColor: '#FFEBEE',
    padding: 12,
    borderRadius: 6,
    marginBottom: 16
  },
  errorText: {
    fontSize: 13,
    color: '#C62828'
  },
  breakdown: {
    marginTop: 8,
    marginLeft: 8
  },
  distribution: {
    marginTop: 8,
    marginLeft: 8
  },
  hint: {
    fontSize: 12,
    color: '#999',
    marginTop: 6,
    marginBottom: 4,
    fontStyle: 'italic'
  },
  pointsPreview: {
    marginTop: 12,
    backgroundColor: '#f9f9f9',
    padding: 10,
    borderRadius: 6
  },
  pointText: {
    fontSize: 11,
    fontFamily: 'monospace',
    color: '#666',
    marginBottom: 2
  },
  mealSection: {
    marginTop: 12,
    marginBottom: 12
  },
  mealTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#555',
    marginBottom: 8
  },
  recCard: {
    backgroundColor: '#f9f9f9',
    padding: 12,
    borderRadius: 6,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#34C759'
  },
  recName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4
  },
  recText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2
  },
  recFit: {
    fontSize: 12,
    color: '#007AFF',
    marginTop: 4,
    fontStyle: 'italic'
  },
  infoBox: {
    backgroundColor: '#FFF3CD',
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#FFC107'
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#856404'
  },
  infoText: {
    fontSize: 13,
    color: '#856404',
    lineHeight: 20
  }
});
