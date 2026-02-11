import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { museeOrsayArtworks } from '../data/artworks/museeOrsay';
import { optimizeTourRoute, calculateTotalTime, formatTime } from '../utils/routeOptimizer';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

/**
 * Tour Route - Interactive map and list view with user location
 */
export default function MapPreviewScreen() {
  const [currentRoom, setCurrentRoom] = useState('');
  const [useCurrentLocation, setUseCurrentLocation] = useState(false);

  // Select first 10 artworks for testing
  const selectedArtworkIds = museeOrsayArtworks.slice(0, 10).map(a => a.id);

  // Generate optimized route
  const optimizedRoute = optimizeTourRoute(museeOrsayArtworks, selectedArtworkIds);
  const totalTime = calculateTotalTime(optimizedRoute);

  // Floor colors
  const getFloorColor = (floor: number) => {
    switch (floor) {
      case 5: return '#757575'; // Gray
      case 2: return '#2196F3'; // Blue
      case 0: return '#E57373'; // Red
      default: return '#999';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Your Tour Route</Text>
        <Text style={styles.subtitle}>
          {optimizedRoute.length} artworks • {formatTime(totalTime)}
        </Text>
        <Text style={styles.startInfo}>
          Starting point: Floor {optimizedRoute[0]?.floor}
        </Text>

        {/* Current Location Input */}
        <View style={styles.locationInput}>
          <Text style={styles.locationLabel}>Your current room (optional):</Text>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder="e.g. Room 32"
              placeholderTextColor="#ccc"
              value={currentRoom}
              onChangeText={setCurrentRoom}
            />
            <TouchableOpacity
              style={[styles.locationButton, useCurrentLocation && styles.locationButtonActive]}
              onPress={() => setUseCurrentLocation(!useCurrentLocation)}
            >
              <Text style={styles.locationButtonText}>
                {useCurrentLocation ? 'Using' : 'Use'}
              </Text>
            </TouchableOpacity>
          </View>
          {useCurrentLocation && currentRoom && (
            <Text style={styles.locationNote}>
              Route will start from {currentRoom}
            </Text>
          )}
        </View>

      </View>

      {/* List View */}
      <ScrollView style={styles.scrollContainer}>
        {optimizedRoute.map((routeItem) => {
          const artwork = museeOrsayArtworks.find((a) => a.id === routeItem.artworkId)!;
          const floorColor = getFloorColor(routeItem.floor);

          return (
            <View key={routeItem.order} style={styles.routeItem}>
              {/* Step Number */}
              <View style={styles.numberBadge}>
                <Text style={styles.numberText}>{routeItem.order}</Text>
              </View>

              {/* Artwork Details */}
              <View style={styles.artworkDetails}>
                <Text style={styles.artworkTitle}>{artwork.title}</Text>
                <Text style={styles.artistName}>{artwork.artist}</Text>

                {/* Floor and Room */}
                <View style={styles.locationRow}>
                  <View style={[styles.floorBadge, { backgroundColor: floorColor }]}>
                    <Text style={styles.floorText}>Floor {routeItem.floor}</Text>
                  </View>
                  <Text style={styles.roomText}>{artwork.location.room}</Text>
                </View>

                {/* Cumulative Time */}
                <Text style={styles.timeText}>
                  Arrive by: {formatTime(routeItem.estimatedCumulativeMinutes)}
                </Text>
              </View>
            </View>
          );
        })}

        {/* Route Summary Footer */}
        <View style={styles.summaryFooter}>
          <Text style={styles.summaryTitle}>Route Summary</Text>
          <Text style={styles.summaryText}>
            • Algorithm: Grouped by floor (low→high), nearest-neighbor within floor
          </Text>
          <Text style={styles.summaryText}>
            • Starting point: Arbitrary (first artwork on lowest floor)
          </Text>
          <Text style={styles.summaryText}>
            • Limitation: No museum entrance or user location considered
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#007AFF',
    padding: 20,
    paddingBottom: 15,
  },
  title: {
    fontSize: 26,
    fontWeight: '700' as any,
    marginBottom: 6,
    color: '#fff',
  },
  subtitle: {
    fontSize: 15,
    color: '#fff',
    opacity: 0.9,
    marginBottom: 8,
  },
  startInfo: {
    fontSize: 13,
    color: '#fff',
    opacity: 0.85,
    fontStyle: 'italic' as any,
    marginBottom: 12,
  },
  locationInput: {
    marginTop: 12,
    marginBottom: 12,
  },
  locationLabel: {
    fontSize: 13,
    color: '#fff',
    marginBottom: 6,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#333',
  },
  locationButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  locationButtonActive: {
    backgroundColor: '#4caf50',
  },
  locationButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600' as any,
  },
  locationNote: {
    fontSize: 12,
    color: '#fff',
    marginTop: 4,
    opacity: 0.9,
  },
  scrollContainer: {
    flex: 1,
    padding: 15,
    backgroundColor: '#f5f5f5',
  },
  routeItem: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  numberBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  numberText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700' as any,
  },
  artworkDetails: {
    flex: 1,
  },
  artworkTitle: {
    fontSize: 17,
    fontWeight: '600' as any,
    color: '#333',
    marginBottom: 4,
  },
  artistName: {
    fontSize: 15,
    color: '#666',
    marginBottom: 8,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  floorBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 10,
  },
  floorText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600' as any,
  },
  roomText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500' as any,
  },
  timeText: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  summaryFooter: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginTop: 10,
    marginBottom: 20,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: '700' as any,
    color: '#333',
    marginBottom: 12,
  },
  summaryText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 6,
    lineHeight: 20,
  },
});
