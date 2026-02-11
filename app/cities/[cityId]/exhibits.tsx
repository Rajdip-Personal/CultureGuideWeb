import { View, Text, StyleSheet, Pressable } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function CityExhibitsScreen() {
  const { cityId } = useLocalSearchParams<{ cityId: string }>();

  const handleModernArtPress = () => {
    router.push('/exhibits/modern-art-gallery');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Exhibits</Text>
        <Text style={styles.subtitle}>Explore museums and their collections</Text>
      </View>

      <View style={styles.content}>
        <Pressable
          style={styles.exhibitCard}
          onPress={handleModernArtPress}
        >
          <Text style={styles.exhibitTitle}>Modern Art Gallery</Text>
          <Text style={styles.exhibitDescription}>
            Featuring Musée d'Orsay with Impressionist and Post-Impressionist masterpieces
          </Text>
          <Text style={styles.arrow}>→</Text>
        </Pressable>

        <View style={styles.comingSoon}>
          <Text style={styles.comingSoonTitle}>Coming Soon</Text>
          <Text style={styles.comingSoonText}>
            • Classical Art Museums{'\n'}
            • Contemporary Art Galleries{'\n'}
            • Special Exhibitions
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 28,
    fontWeight: '700' as any,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
  content: {
    padding: 15,
  },
  exhibitCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    position: 'relative' as any,
  },
  exhibitTitle: {
    fontSize: 22,
    fontWeight: '700' as any,
    marginBottom: 8,
    color: '#333',
  },
  exhibitDescription: {
    fontSize: 15,
    color: '#666',
    lineHeight: 22,
    paddingRight: 30,
  },
  arrow: {
    position: 'absolute' as any,
    right: 20,
    top: '50%' as any,
    fontSize: 24,
    color: '#007AFF',
  },
  comingSoon: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    marginTop: 10,
  },
  comingSoonTitle: {
    fontSize: 18,
    fontWeight: '700' as any,
    color: '#999',
    marginBottom: 12,
  },
  comingSoonText: {
    fontSize: 14,
    color: '#999',
    lineHeight: 24,
  },
});
