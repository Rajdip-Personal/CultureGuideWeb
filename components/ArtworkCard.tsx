import { View, Text, StyleSheet, Pressable, Image } from 'react-native';
import { Artwork } from '../types';

interface ArtworkCardProps {
  artwork: Artwork;
  showLocation?: boolean;
  isSelected?: boolean;
  onPress?: () => void;
}

export default function ArtworkCard({ artwork, showLocation = false, isSelected = false, onPress }: ArtworkCardProps) {
  return (
    <Pressable
      style={[styles.card, isSelected && styles.cardSelected]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Image
        source={{ uri: artwork.imageUrl }}
        style={styles.image}
        resizeMode="cover"
      />
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>
          {artwork.title}
        </Text>
        <Text style={styles.artist}>{artwork.artist}</Text>
        <Text style={styles.year}>{artwork.year}</Text>

        {showLocation && (
          <View style={styles.locationBadge}>
            <Text style={styles.locationText}>
              Floor {artwork.location.floor} • {artwork.location.room}
            </Text>
          </View>
        )}

        {artwork.imageCached && (
          <View style={styles.cachedBadge}>
            <Text style={styles.cachedText}>↓ Cached</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    marginBottom: 15,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cardSelected: {
    borderColor: '#007AFF',
    borderWidth: 2,
  },
  image: {
    width: '100%',
    height: 200,
  },
  content: {
    padding: 15,
  },
  title: {
    fontSize: 18,
    fontWeight: '700' as any,
    marginBottom: 5,
    color: '#333',
  },
  artist: {
    fontSize: 16,
    color: '#007AFF',
    marginBottom: 3,
  },
  year: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  locationBadge: {
    backgroundColor: '#f0f8ff',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    alignSelf: 'flex-start',
    marginTop: 5,
  },
  locationText: {
    fontSize: 12,
    color: '#007AFF',
    fontWeight: '600' as any,
  },
  cachedBadge: {
    position: 'absolute' as any,
    top: 10,
    right: 10,
    backgroundColor: '#4caf50',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  cachedText: {
    fontSize: 11,
    color: '#fff',
    fontWeight: '600' as any,
  },
});
