import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { parseItineraryWithAI, getTokenUsageStats } from '../services/itineraryParser';
import { findLandmarkByName, PARIS_LANDMARKS } from '../data/landmarks/paris';
import { storageService } from '../services/storageService';
import { DailyItinerary, ItineraryAttraction } from '../types';

export default function TestItineraryScreen() {
  const [itineraryText, setItineraryText] = useState(
    '9:00 AM - Louvre Museum (2 hours)\nLunch break\n2:00 PM - Walk to Notre Dame\n3:00 PM - Notre Dame Cathedral (1 hour)\nEvening - Eiffel Tower'
  );
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [tokenStats, setTokenStats] = useState<any>(null);

  const handleParse = async () => {
    console.log('=== Starting Parse ===');
    console.log('API Key exists:', !!process.env.EXPO_PUBLIC_OPENAI_API_KEY);
    console.log('API Key prefix:', process.env.EXPO_PUBLIC_OPENAI_API_KEY?.substring(0, 10));

    if (!process.env.EXPO_PUBLIC_OPENAI_API_KEY) {
      Alert.alert(
        'API Key Missing',
        'Please set EXPO_PUBLIC_OPENAI_API_KEY in your .env file'
      );
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      console.log('Calling parseItineraryWithAI...');
      // Parse with AI
      const parsed = await parseItineraryWithAI(itineraryText, 'paris');
      console.log('Parsed result:', parsed);

      // Lookup landmarks for each attraction
      const attractionsWithCoords = parsed.attractions.map((attr) => {
        const landmark = findLandmarkByName(attr.name);
        return {
          ...attr,
          coordinates: landmark?.coordinates,
          foundInDatabase: !!landmark
        };
      });
      console.log('Attractions with coords:', attractionsWithCoords);

      // Get token usage stats
      const stats = await getTokenUsageStats();
      console.log('Token stats:', stats);

      setResult({
        attractions: attractionsWithCoords,
        warning: parsed.warning,
        tokenUsage: parsed.tokenUsage
      });
      setTokenStats(stats);

      // Test storage
      const testItinerary: DailyItinerary = {
        id: `test-${Date.now()}`,
        date: '2025-04-15',
        cityId: 'paris',
        attractions: attractionsWithCoords,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      await storageService.saveItinerary(testItinerary);
      console.log('Itinerary saved successfully');

      Alert.alert('Success!', 'Itinerary parsed and saved successfully');
    } catch (error: any) {
      console.error('=== Parse Error ===');
      console.error('Error type:', error.constructor.name);
      console.error('Error message:', error.message);
      console.error('Full error:', error);
      console.error('Error stack:', error.stack);

      const errorMessage = error.message || 'Failed to parse itinerary';
      Alert.alert(
        'Error',
        `${errorMessage}\n\nCheck the console for details.`
      );

      // Also set the error in the result so user can see it
      setResult({
        error: errorMessage,
        details: error.stack
      });
    } finally {
      console.log('=== Parse Complete ===');
      setLoading(false);
    }
  };

  const handleTestLandmarks = () => {
    const testResults = PARIS_LANDMARKS.map((landmark) => {
      const found = findLandmarkByName(landmark.name);
      return {
        name: landmark.name,
        found: !!found,
        coords: found?.coordinates
      };
    });

    setResult({ landmarkTest: testResults });
  };

  const handleLoadSaved = async () => {
    const itinerary = await storageService.getItinerary('2025-04-15', 'paris');
    setResult({ savedItinerary: itinerary });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <Text style={styles.title}>🧪 Itinerary Parser Test</Text>

        <View style={styles.section}>
          <Text style={styles.label}>Enter Itinerary:</Text>
          <TextInput
            style={styles.textInput}
            value={itineraryText}
            onChangeText={setItineraryText}
            multiline={true}
            numberOfLines={6}
            placeholder="Enter your itinerary..."
          />
        </View>

        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[styles.button, styles.primaryButton]}
            onPress={handleParse}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Parse with AI</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.button} onPress={handleTestLandmarks}>
            <Text style={styles.buttonText}>Test Landmarks</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.button} onPress={handleLoadSaved}>
            <Text style={styles.buttonText}>Load Saved</Text>
          </TouchableOpacity>
        </View>

        {tokenStats && (
          <View style={styles.statsBox}>
            <Text style={styles.statsTitle}>📊 Token Usage Stats</Text>
            <Text style={styles.statsText}>Used: {tokenStats.used.toLocaleString()} tokens</Text>
            <Text style={styles.statsText}>
              Percentage: {tokenStats.percentage}% of {tokenStats.limit.toLocaleString()}
            </Text>
            <Text style={styles.statsText}>Cost Estimate: {tokenStats.costEstimate}</Text>
          </View>
        )}

        {result && (
          <View style={styles.resultBox}>
            <Text style={styles.resultTitle}>Results:</Text>
            <ScrollView style={styles.resultScroll}>
              <Text style={styles.resultText}>{JSON.stringify(result, null, 2)}</Text>
            </ScrollView>
          </View>
        )}

        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>ℹ️ Setup Instructions:</Text>
          <Text style={styles.infoText}>
            1. Create a .env file in the project root{'\n'}
            2. Add: EXPO_PUBLIC_OPENAI_API_KEY=your-api-key-here{'\n'}
            3. Restart the development server{'\n'}
            4. Test the parser above!
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📍 Available Landmarks:</Text>
          {PARIS_LANDMARKS.map((landmark) => (
            <View key={landmark.id} style={styles.landmarkItem}>
              <Text style={styles.landmarkName}>{landmark.name}</Text>
              <Text style={styles.landmarkAliases}>
                Aliases: {landmark.aliases.join(', ')}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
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
    marginBottom: 20,
    color: '#333'
  },
  section: {
    marginBottom: 20
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    color: '#555'
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    color: '#555'
  },
  textInput: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    fontSize: 14,
    minHeight: 120,
    textAlignVertical: 'top'
  },
  buttonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20
  },
  button: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    minWidth: 100,
    alignItems: 'center'
  },
  primaryButton: {
    backgroundColor: '#34C759'
  },
  buttonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600'
  },
  statsBox: {
    backgroundColor: '#E3F2FD',
    padding: 16,
    borderRadius: 8,
    marginBottom: 20
  },
  statsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#1976D2'
  },
  statsText: {
    fontSize: 14,
    color: '#333',
    marginBottom: 4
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
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333'
  },
  resultScroll: {
    maxHeight: 300
  },
  resultText: {
    fontSize: 12,
    fontFamily: 'monospace',
    color: '#555'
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
  },
  landmarkItem: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 6,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0'
  },
  landmarkName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4
  },
  landmarkAliases: {
    fontSize: 12,
    color: '#666'
  }
});
