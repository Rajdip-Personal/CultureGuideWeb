import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState, useEffect } from 'react';
import { museeOrsayArtworks } from '../../../../../data/artworks/museeOrsay';
import { storageService } from '../../../../../services/storageService';
import { calculateRemainingTime, formatTime } from '../../../../../utils/routeOptimizer';
import { Tour, Artwork } from '../../../../../types';

export default function TourExecutionScreen() {
  const { tourId } = useLocalSearchParams<{ tourId: string }>();
  const [tour, setTour] = useState<Tour | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTour();
  }, [tourId]);

  const loadTour = async () => {
    try {
      const tours = await storageService.getTours();
      const foundTour = tours.find((t) => t.id === tourId);
      setTour(foundTour || null);
    } catch (error) {
      console.error('Error loading tour:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleVisited = async (artworkId: string) => {
    if (!tour) return;

    const isVisited = tour.visitedArtworks.includes(artworkId);
    let updatedVisited: string[];

    if (isVisited) {
      updatedVisited = tour.visitedArtworks.filter((id) => id !== artworkId);
    } else {
      updatedVisited = [...tour.visitedArtworks, artworkId];
    }

    // Update local state
    setTour({ ...tour, visitedArtworks: updatedVisited });

    // Persist to storage
    await storageService.updateTourProgress(tour.id, updatedVisited);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading tour...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!tour) {
    return (
      <SafeAreaView style={styles.container}>
        <Stack.Screen
          options={{
            title: 'Tour Not Found',
            headerShown: true,
          }}
        />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Tour not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Get artworks for this tour in optimized order
  const tourArtworks: Artwork[] = tour.optimizedRoute
    ? tour.optimizedRoute.map((route) => {
        return museeOrsayArtworks.find((a) => a.id === route.artworkId)!;
      })
    : tour.artworkIds.map((id) => museeOrsayArtworks.find((a) => a.id === id)!);

  const totalArtworks = tourArtworks.length;
  const visitedCount = tour.visitedArtworks.length;
  const progressPercentage = totalArtworks > 0 ? (visitedCount / totalArtworks) * 100 : 0;

  const remainingTime = tour.optimizedRoute
    ? calculateRemainingTime(tour.optimizedRoute, tour.visitedArtworks)
    : (totalArtworks - visitedCount) * 10;

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen
        options={{
          title: tour.name,
          headerShown: true,
          headerBackTitle: 'Back',
        }}
      />

      {/* Tour Overview */}
      <View style={styles.overview}>
        <View style={styles.overviewHeader}>
          <Text style={styles.tourName}>{tour.name}</Text>
          {tour.isCompleted && (
            <View style={styles.completedBadge}>
              <Text style={styles.completedText}>✓ Completed</Text>
            </View>
          )}
        </View>

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>
              {visitedCount}/{totalArtworks}
            </Text>
            <Text style={styles.statLabel}>Visited</Text>
          </View>

          <View style={styles.stat}>
            <Text style={styles.statValue}>{Math.round(progressPercentage)}%</Text>
            <Text style={styles.statLabel}>Progress</Text>
          </View>

          <View style={styles.stat}>
            <Text style={styles.statValue}>{formatTime(remainingTime)}</Text>
            <Text style={styles.statLabel}>Remaining</Text>
          </View>
        </View>

        {/* Progress bar */}
        <View style={styles.progressBarBackground}>
          <View
            style={[
              styles.progressBarFill,
              {
                width: `${progressPercentage}%`,
                backgroundColor: tour.isCompleted ? '#4caf50' : '#007AFF',
              },
            ]}
          />
        </View>
      </View>

      {/* Checklist */}
      <ChecklistView
        artworks={tourArtworks}
        visitedIds={tour.visitedArtworks}
        onToggle={handleToggleVisited}
      />
    </SafeAreaView>
  );
}

// Checklist View Component
function ChecklistView({
  artworks,
  visitedIds,
  onToggle,
}: {
  artworks: Artwork[];
  visitedIds: string[];
  onToggle: (id: string) => void;
}) {
  const renderItem = ({ item, index }: { item: Artwork; index: number }) => {
    const isVisited = visitedIds.includes(item.id);

    return (
      <TouchableOpacity
        style={[styles.checklistItem, isVisited && styles.checklistItemVisited]}
        onPress={() => onToggle(item.id)}
        activeOpacity={0.7}
      >
        <View style={styles.checklistLeft}>
          <View style={styles.orderNumber}>
            <Text style={styles.orderNumberText}>{index + 1}</Text>
          </View>

          <Image source={{ uri: item.imageUrl }} style={styles.checklistImage} />

          <View style={styles.checklistInfo}>
            <Text style={[styles.checklistTitle, isVisited && styles.textStrikethrough]} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={styles.checklistArtist}>{item.artist}</Text>
            <Text style={styles.checklistLocation}>
              Floor {item.location.floor} • {item.location.room}
            </Text>
          </View>
        </View>

        <View style={[styles.checkbox, isVisited && styles.checkboxChecked]}>
          {isVisited && <Text style={styles.checkmark}>✓</Text>}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <FlatList
      data={artworks}
      renderItem={renderItem}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.checklistContent}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 18,
    color: '#666',
  },
  overview: {
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  overviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  tourName: {
    fontSize: 24,
    fontWeight: '700' as any,
    color: '#333',
    flex: 1,
  },
  completedBadge: {
    backgroundColor: '#e8f5e9',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 15,
  },
  completedText: {
    fontSize: 12,
    color: '#4caf50',
    fontWeight: '600' as any,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 15,
  },
  stat: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700' as any,
    color: '#007AFF',
    marginBottom: 3,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
  },
  progressBarBackground: {
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  checklistContent: {
    padding: 15,
  },
  checklistItem: {
    backgroundColor: '#fff',
    padding: 15,
    marginBottom: 12,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  checklistItemVisited: {
    opacity: 0.7,
    backgroundColor: '#f8f9fa',
  },
  checklistLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  orderNumber: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  orderNumberText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700' as any,
  },
  checklistImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
  },
  checklistInfo: {
    flex: 1,
  },
  checklistTitle: {
    fontSize: 16,
    fontWeight: '600' as any,
    color: '#333',
    marginBottom: 3,
  },
  textStrikethrough: {
    textDecorationLine: 'line-through',
    color: '#999',
  },
  checklistArtist: {
    fontSize: 14,
    color: '#007AFF',
    marginBottom: 3,
  },
  checklistLocation: {
    fontSize: 12,
    color: '#666',
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  checkboxChecked: {
    backgroundColor: '#4caf50',
    borderColor: '#4caf50',
  },
  checkmark: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700' as any,
  },
});
