import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import ArtworkCard from '../../../components/ArtworkCard';
import ZoomableMapWeb from '../../../components/ZoomableMapWeb';
import { museeOrsayArtworks } from '../../../data/artworks/museeOrsay';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const ORSAY_FLOOR_PLAN = require('../../../assets/images/musee-orsay-floor-plan.png');

export default function MuseeOrsayScreen() {
  const handleArtworkPress = (artworkId: string) => {
    router.push(`/exhibits/modern-art-gallery/musee-orsay/artworks/${artworkId}` as any);
  };

  const handleBuildTourPress = () => {
    router.push('/exhibits/modern-art-gallery/musee-orsay/tours/builder' as any);
  };

  const handleMyToursPress = () => {
    router.push('/exhibits/modern-art-gallery/musee-orsay/tours' as any);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        {/* Museum Information */}
        <View style={styles.infoSection}>
          <Text style={styles.title}>Musée d'Orsay</Text>
          <Text style={styles.subtitle}>Paris, France</Text>

          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>Address</Text>
            <Text style={styles.infoText}>1 Rue de la Légion d'Honneur, 75007 Paris, France</Text>
          </View>

          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>Hours</Text>
            <Text style={styles.infoText}>9:30 AM - 6:00 PM</Text>
            <Text style={styles.infoText}>Closed Mondays</Text>
          </View>

          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>About</Text>
            <Text style={styles.infoText}>
              The Musée d'Orsay is a museum in Paris, France, on the Left Bank of the Seine.
              It is housed in the former Gare d'Orsay, a Beaux-Arts railway station built between 1898 and 1900.
              The museum holds mainly French art dating from 1848 to 1914, including paintings, sculptures,
              furniture, and photography, and is best known for its extensive collection of Impressionist and
              Post-Impressionist masterpieces.
            </Text>
          </View>
        </View>

        {/* Interactive Map Section */}
        <View style={styles.mapSection}>
          <Text style={styles.mapTitle}>Interactive Museum Map</Text>
          <Text style={styles.mapInstructions}>
            Use +/- buttons to zoom • Drag to pan around the map
          </Text>

          <View style={styles.mapWrapper}>
            <ZoomableMapWeb
              imageSource={ORSAY_FLOOR_PLAN}
              width={SCREEN_WIDTH - 30}
              height={500}
            />
          </View>
        </View>

        {/* Highlights Section */}
        <View style={styles.highlightsSection}>
          <Text style={styles.sectionTitle}>Collection Highlights</Text>

          <View style={styles.highlightCard}>
            <Text style={styles.highlightTitle}>Impressionist Gallery</Text>
            <Text style={styles.highlightText}>
              Features works by Monet, Renoir, Degas, and more
            </Text>
          </View>

          <View style={styles.highlightCard}>
            <Text style={styles.highlightTitle}>Post-Impressionist Collection</Text>
            <Text style={styles.highlightText}>
              Including Van Gogh, Cézanne, Gauguin, and Seurat
            </Text>
          </View>

          <View style={styles.highlightCard}>
            <Text style={styles.highlightTitle}>Sculpture Terrace</Text>
            <Text style={styles.highlightText}>
              Outdoor sculptures with views of the Seine
            </Text>
          </View>
        </View>

        {/* Artwork Highlights Section */}
        <View style={styles.artworkSection}>
          <Text style={styles.sectionTitle}>Artwork Highlights</Text>
          <Text style={styles.artworkSubtitle}>
            Explore 20 of the most famous masterpieces in our collection
          </Text>

          <View style={styles.tourButtonsContainer}>
            <TouchableOpacity style={styles.primaryButton} onPress={handleBuildTourPress}>
              <Text style={styles.primaryButtonText}>Build Your Tour</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.secondaryButton} onPress={handleMyToursPress}>
              <Text style={styles.secondaryButtonText}>My Tours</Text>
            </TouchableOpacity>
          </View>

          {museeOrsayArtworks.map((artwork) => (
            <ArtworkCard
              key={artwork.id}
              artwork={artwork}
              showLocation={true}
              onPress={() => handleArtworkPress(artwork.id)}
            />
          ))}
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
  infoSection: {
    backgroundColor: '#fff',
    padding: 20,
    marginBottom: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: '700' as any,
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 18,
    color: '#007AFF',
    marginBottom: 20,
  },
  infoCard: {
    marginBottom: 20,
  },
  infoLabel: {
    fontSize: 16,
    fontWeight: '700' as any,
    color: '#333',
    marginBottom: 5,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  mapSection: {
    backgroundColor: '#fff',
    padding: 15,
    marginBottom: 10,
  },
  mapHeader: {
    marginBottom: 10,
  },
  mapTitle: {
    fontSize: 24,
    fontWeight: '700' as any,
    marginBottom: 10,
  },
  mapInstructions: {
    backgroundColor: '#f0f8ff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  mapWrapper: {
    backgroundColor: '#fff',
    borderRadius: 10,
    overflow: 'hidden',
    height: 500,
  },
  highlightsSection: {
    backgroundColor: '#fff',
    padding: 20,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '700' as any,
    marginBottom: 15,
  },
  highlightCard: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
  },
  highlightTitle: {
    fontSize: 18,
    fontWeight: '600' as any,
    marginBottom: 5,
  },
  highlightText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  artworkSection: {
    backgroundColor: '#fff',
    padding: 20,
    marginBottom: 20,
  },
  artworkSubtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
    lineHeight: 22,
  },
  tourButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 25,
    gap: 10,
  },
  primaryButton: {
    flex: 1,
    backgroundColor: '#007AFF',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700' as any,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: '#fff',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#007AFF',
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '700' as any,
  },
});
