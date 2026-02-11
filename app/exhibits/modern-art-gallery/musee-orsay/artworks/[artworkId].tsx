import { View, Text, StyleSheet, Image, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, Stack } from 'expo-router';
import { useState, useEffect } from 'react';
import { museeOrsayArtworks } from '../../../../../data/artworks/museeOrsay';
import { storageService } from '../../../../../services/storageService';

export default function ArtworkDetailScreen() {
  const { artworkId } = useLocalSearchParams<{ artworkId: string }>();
  const artwork = museeOrsayArtworks.find((a) => a.id === artworkId);
  const [isCached, setIsCached] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkCache();
  }, [artworkId]);

  const checkCache = async () => {
    if (artworkId) {
      const cached = await storageService.isArtworkCached(artworkId);
      setIsCached(cached);
    }
    setLoading(false);
  };

  const downloadForOffline = async () => {
    if (!artwork) return;

    try {
      Alert.alert('Downloading...', 'This artwork will be available offline');
      await storageService.cacheArtworkImage(artwork.id, artwork.imageUrl);
      setIsCached(true);
      Alert.alert('Success', 'Artwork downloaded and available offline!');
    } catch (error) {
      Alert.alert('Error', 'Failed to download artwork');
    }
  };

  if (!artwork) {
    return (
      <SafeAreaView style={styles.container}>
        <Stack.Screen
          options={{
            title: 'Artwork Not Found',
            headerShown: true,
          }}
        />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Artwork not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen
        options={{
          title: artwork.title,
          headerShown: true,
          headerBackTitle: 'Back',
        }}
      />
      <ScrollView>
        {/* Artwork Image */}
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: artwork.imageUrl }}
            style={styles.image}
            resizeMode="contain"
          />
          {isCached && (
            <View style={styles.cachedBadge}>
              <Text style={styles.cachedText}>✓ Available Offline</Text>
            </View>
          )}
        </View>

        {/* Artwork Information */}
        <View style={styles.infoSection}>
          <Text style={styles.title}>{artwork.title}</Text>
          <Text style={styles.artist}>{artwork.artist}</Text>
          <Text style={styles.year}>{artwork.year}</Text>

          {/* Location Card */}
          <View style={styles.locationCard}>
            <Text style={styles.locationLabel}>Location in Museum</Text>
            <Text style={styles.locationText}>Floor {artwork.location.floor}</Text>
            <Text style={styles.locationText}>{artwork.location.room}</Text>
          </View>

          {/* Viewing Time */}
          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>Estimated Viewing Time</Text>
            <Text style={styles.infoText}>{artwork.estimatedViewingMinutes} minutes</Text>
          </View>

          {/* Description */}
          <View style={styles.descriptionCard}>
            <Text style={styles.descriptionLabel}>About This Artwork</Text>
            <Text style={styles.description}>{artwork.description}</Text>
          </View>

          {/* Download Button */}
          {!isCached && (
            <TouchableOpacity
              style={styles.downloadButton}
              onPress={downloadForOffline}
              disabled={loading}
            >
              <Text style={styles.downloadButtonText}>
                📥 Download for Offline Viewing
              </Text>
            </TouchableOpacity>
          )}

          {isCached && (
            <View style={styles.offlineInfo}>
              <Text style={styles.offlineInfoText}>
                This artwork is available offline
              </Text>
            </View>
          )}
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 18,
    color: '#666',
  },
  imageContainer: {
    backgroundColor: '#fff',
    padding: 15,
    position: 'relative' as any,
  },
  image: {
    width: '100%',
    height: 400,
    borderRadius: 10,
  },
  cachedBadge: {
    position: 'absolute' as any,
    top: 25,
    right: 25,
    backgroundColor: '#4caf50',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  cachedText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600' as any,
  },
  infoSection: {
    backgroundColor: '#fff',
    padding: 20,
    marginTop: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: '700' as any,
    color: '#333',
    marginBottom: 8,
  },
  artist: {
    fontSize: 20,
    color: '#007AFF',
    marginBottom: 5,
  },
  year: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
  },
  locationCard: {
    backgroundColor: '#f0f8ff',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  locationLabel: {
    fontSize: 14,
    fontWeight: '700' as any,
    color: '#007AFF',
    marginBottom: 8,
    textTransform: 'uppercase' as any,
  },
  locationText: {
    fontSize: 16,
    color: '#333',
    marginBottom: 3,
  },
  infoCard: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '700' as any,
    color: '#666',
    marginBottom: 5,
    textTransform: 'uppercase' as any,
  },
  infoText: {
    fontSize: 16,
    color: '#333',
  },
  descriptionCard: {
    marginBottom: 20,
  },
  descriptionLabel: {
    fontSize: 18,
    fontWeight: '700' as any,
    color: '#333',
    marginBottom: 10,
  },
  description: {
    fontSize: 16,
    color: '#666',
    lineHeight: 26,
  },
  downloadButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  downloadButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700' as any,
  },
  offlineInfo: {
    backgroundColor: '#e8f5e9',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  offlineInfoText: {
    fontSize: 14,
    color: '#4caf50',
    fontWeight: '600' as any,
  },
});
