import { View, Text, StyleSheet, Pressable, TouchableOpacity } from 'react-native';
import { Tour, Artwork } from '../types';
import { calculateTotalTime, formatTime } from '../utils/routeOptimizer';

interface TourCardProps {
  tour: Tour;
  artworks: Artwork[];
  onPress?: () => void;
  onDelete?: () => void;
}

export default function TourCard({ tour, artworks, onPress, onDelete }: TourCardProps) {
  const totalArtworks = tour.artworkIds.length;
  const visitedCount = tour.visitedArtworks.length;
  const progressPercentage = totalArtworks > 0 ? (visitedCount / totalArtworks) * 100 : 0;

  // Calculate estimated time from optimized route
  const estimatedTime = tour.optimizedRoute
    ? calculateTotalTime(tour.optimizedRoute)
    : totalArtworks * 10; // Fallback: 10 min per artwork

  // Format date
  const createdDate = new Date(tour.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <Pressable style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.tourName} numberOfLines={1}>
            {tour.name}
          </Text>
          <Text style={styles.tourDate}>{createdDate}</Text>
        </View>

        {onDelete && (
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={(e) => {
              e.stopPropagation();
              onDelete();
            }}
          >
            <Text style={styles.deleteButtonText}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{totalArtworks}</Text>
          <Text style={styles.statLabel}>Artworks</Text>
        </View>

        <View style={styles.stat}>
          <Text style={styles.statValue}>{formatTime(estimatedTime)}</Text>
          <Text style={styles.statLabel}>Duration</Text>
        </View>

        <View style={styles.stat}>
          <Text style={styles.statValue}>
            {visitedCount}/{totalArtworks}
          </Text>
          <Text style={styles.statLabel}>Visited</Text>
        </View>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressContainer}>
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
        <Text style={styles.progressText}>{Math.round(progressPercentage)}%</Text>
      </View>

      {tour.isCompleted && (
        <View style={styles.completedBadge}>
          <Text style={styles.completedText}>✓ Completed</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    padding: 20,
    marginBottom: 15,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 15,
  },
  headerLeft: {
    flex: 1,
    marginRight: 10,
  },
  tourName: {
    fontSize: 20,
    fontWeight: '700' as any,
    color: '#333',
    marginBottom: 5,
  },
  tourDate: {
    fontSize: 13,
    color: '#999',
  },
  deleteButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#ff3b30',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700' as any,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 15,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#e0e0e0',
  },
  stat: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700' as any,
    color: '#007AFF',
    marginBottom: 3,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressBarBackground: {
    flex: 1,
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    overflow: 'hidden',
    marginRight: 10,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 14,
    fontWeight: '600' as any,
    color: '#666',
    minWidth: 40,
  },
  completedBadge: {
    backgroundColor: '#e8f5e9',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginTop: 12,
  },
  completedText: {
    fontSize: 13,
    color: '#4caf50',
    fontWeight: '600' as any,
  },
});
