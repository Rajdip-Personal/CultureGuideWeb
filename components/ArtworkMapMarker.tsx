import { View, Text, StyleSheet } from 'react-native';
import { Artwork } from '../types';

interface ArtworkMapMarkerProps {
  artwork: Artwork;
  number: number;
  isVisited?: boolean;
}

/**
 * Numbered map marker for artworks on museum map
 * Position is determined by artwork.location.coordinates (x, y as percentages 0-100)
 * Blue by default, green when visited
 */
export default function ArtworkMapMarker({ artwork, number, isVisited = false }: ArtworkMapMarkerProps) {
  const coordinates = artwork.location.coordinates;

  if (!coordinates) {
    return null; // Don't render if no coordinates
  }

  const markerColor = isVisited ? '#4caf50' : '#007AFF';

  return (
    <View
      style={[
        styles.marker,
        {
          left: `${coordinates.x}%`,
          top: `${coordinates.y}%`,
          backgroundColor: markerColor,
        },
      ]}
    >
      <Text style={styles.markerNumber}>{number}</Text>
      {/* Pin pointer */}
      <View
        style={[
          styles.markerPointer,
          {
            borderTopColor: markerColor,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  marker: {
    position: 'absolute' as any,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
    // Center the marker on the coordinate
    transform: [{ translateX: -16 }, { translateY: -16 }],
  },
  markerNumber: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700' as any,
  },
  markerPointer: {
    position: 'absolute' as any,
    bottom: -8,
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
});
