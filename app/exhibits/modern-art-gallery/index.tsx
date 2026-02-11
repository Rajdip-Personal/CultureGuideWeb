import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

interface Museum {
  id: string;
  name: string;
  location: string;
  description: string;
  route: string;
}

export default function ModernArtGalleryScreen() {
  console.log('ModernArtGalleryScreen loaded');

  const handleNavigation = (route: string) => {
    console.log('Modern Art Gallery navigating to:', route);
    try {
      router.push(route as any);
      console.log('Navigation successful');
    } catch (error) {
      console.error('Navigation error:', error);
    }
  };

  const museums: Museum[] = [
    {
      id: '1',
      name: 'Musée d\'Orsay',
      location: 'Paris, France',
      description: 'Home to the world\'s finest collection of Impressionist and Post-Impressionist masterpieces',
      route: '/exhibits/modern-art-gallery/musee-orsay',
    },
  ];

  const renderItem = ({ item }: { item: Museum }) => (
    <Pressable
      style={styles.card}
      onPress={() => handleNavigation(item.route)}
    >
      <Text style={styles.cardTitle}>{item.name}</Text>
      <Text style={styles.location}>{item.location}</Text>
      <Text style={styles.cardDescription}>{item.description}</Text>
      <Text style={styles.arrow}>→</Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Modern Art Gallery</Text>
        <Text style={styles.headerSubtitle}>Experience Impressionist and Post-Impressionist masterpieces</Text>
      </View>
      <FlatList
        data={museums}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700' as any,
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#666',
  },
  listContent: {
    padding: 15,
  },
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
    position: 'relative' as any,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700' as any,
    marginBottom: 5,
  },
  location: {
    fontSize: 14,
    color: '#007AFF',
    marginBottom: 8,
  },
  cardDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  arrow: {
    position: 'absolute' as any,
    right: 20,
    top: '50%' as any,
    fontSize: 24,
    color: '#007AFF',
  },
});
