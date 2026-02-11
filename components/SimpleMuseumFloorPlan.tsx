import React from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions } from 'react-native';

interface Marker {
  artwork: any;
  number: number;
  isVisited: boolean;
}

interface SimpleMuseumFloorPlanProps {
  markers: Marker[];
  width?: number;
  height?: number;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function SimpleMuseumFloorPlan({
  markers,
  width = SCREEN_WIDTH - 40,
  height = 700,
}: SimpleMuseumFloorPlanProps) {
  // Group markers by floor
  const markersByFloor = markers.reduce((acc, marker) => {
    const floor = marker.artwork.location.floor;
    if (!acc[floor]) acc[floor] = [];
    acc[floor].push(marker);
    return acc;
  }, {} as Record<number, Marker[]>);

  const floors = [
    {
      id: 5,
      name: 'Floor 5',
      subtitle: 'Post-Impressionism',
      color: '#757575',
      markers: markersByFloor[5] || [],
    },
    {
      id: 2,
      name: 'Floor 2',
      subtitle: 'Impressionism',
      color: '#2196F3',
      markers: markersByFloor[2] || [],
    },
    {
      id: 0,
      name: 'Floor 0',
      subtitle: 'Realism & Early Works',
      color: '#E57373',
      markers: markersByFloor[0] || [],
    },
  ];

  return (
    <ScrollView style={[styles.container, { width, maxHeight: height }]}>
      {floors.map((floor) => (
        <View key={floor.id} style={styles.floorSection}>
          {/* Floor Header */}
          <View style={[styles.floorHeader, { backgroundColor: floor.color }]}>
            <Text style={styles.floorName}>{floor.name}</Text>
            <Text style={styles.floorSubtitle}>{floor.subtitle}</Text>
            <Text style={styles.artworkCount}>
              {floor.markers.length} artwork{floor.markers.length !== 1 ? 's' : ''}
            </Text>
          </View>

          {/* Floor Content */}
          <View style={[styles.floorContent, { borderLeftColor: floor.color }]}>
            {floor.markers.length > 0 ? (
              floor.markers.map((marker) => (
                <View key={marker.number} style={styles.artworkItem}>
                  {/* Marker Number */}
                  <View
                    style={[
                      styles.markerBadge,
                      {
                        backgroundColor: marker.isVisited ? '#4caf50' : '#007AFF',
                      },
                    ]}
                  >
                    <Text style={styles.markerNumber}>{marker.number}</Text>
                  </View>

                  {/* Artwork Info */}
                  <View style={styles.artworkInfo}>
                    <Text style={styles.artworkTitle} numberOfLines={2}>
                      {marker.artwork.title}
                    </Text>
                    <Text style={styles.artworkArtist}>{marker.artwork.artist}</Text>
                    <Text style={styles.artworkLocation}>
                      {marker.artwork.location.room}
                    </Text>
                  </View>

                  {/* Status Badge */}
                  {marker.isVisited && (
                    <View style={styles.visitedBadge}>
                      <Text style={styles.visitedText}>✓</Text>
                    </View>
                  )}
                </View>
              ))
            ) : (
              <Text style={styles.emptyText}>No artworks on this floor</Text>
            )}
          </View>
        </View>
      ))}

      {/* Legend */}
      <View style={styles.legend}>
        <Text style={styles.legendTitle}>Legend:</Text>
        <View style={styles.legendItems}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#007AFF' }]} />
            <Text style={styles.legendText}>Not Visited</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#4caf50' }]} />
            <Text style={styles.legendText}>Visited</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    padding: 10,
  },
  floorSection: {
    marginBottom: 20,
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  floorHeader: {
    padding: 15,
    alignItems: 'center',
  },
  floorName: {
    fontSize: 24,
    fontWeight: '700' as any,
    color: '#fff',
    marginBottom: 4,
  },
  floorSubtitle: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
    marginBottom: 8,
  },
  artworkCount: {
    fontSize: 12,
    color: '#fff',
    opacity: 0.8,
    fontWeight: '600' as any,
  },
  floorContent: {
    padding: 15,
    borderLeftWidth: 4,
  },
  artworkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  markerBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  markerNumber: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700' as any,
  },
  artworkInfo: {
    flex: 1,
  },
  artworkTitle: {
    fontSize: 16,
    fontWeight: '600' as any,
    color: '#333',
    marginBottom: 4,
  },
  artworkArtist: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  artworkLocation: {
    fontSize: 12,
    color: '#007AFF',
    fontWeight: '500' as any,
  },
  visitedBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#4caf50',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  visitedText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700' as any,
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic' as any,
    textAlign: 'center',
    paddingVertical: 10,
  },
  legend: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    marginTop: 10,
    marginBottom: 10,
  },
  legendTitle: {
    fontSize: 16,
    fontWeight: '600' as any,
    color: '#333',
    marginBottom: 10,
  },
  legendItems: {
    flexDirection: 'row',
    gap: 20,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  legendText: {
    fontSize: 14,
    color: '#666',
  },
});
