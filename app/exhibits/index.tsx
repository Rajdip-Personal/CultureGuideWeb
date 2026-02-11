import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { storageService } from '../../services/storageService';

interface Museum {
  id: string;
  title: string;
  description: string;
  route: string;
}

export default function ExhibitsScreen() {
  const [museums, setMuseums] = useState<Museum[]>([]);

  console.log('ExhibitsScreen loaded');

  const handleNavigation = (route: string) => {
    console.log('Exhibits navigating to:', route);
    try {
      router.push(route as any);
      console.log('Navigation successful');
    } catch (error) {
      console.error('Navigation error:', error);
    }
  };

  useEffect(() => {
    loadMuseums();
  }, []);

  const loadMuseums = async () => {
    // Always use fresh data with routes - clear old cached data
    const demoMuseums: Museum[] = [
      {
        id: '1',
        title: 'Ancient Civilizations',
        description: 'Explore artifacts from ancient Egypt, Rome, and Greece',
        route: '/exhibits/ancient-civilizations',
      },
      {
        id: '2',
        title: 'Modern Art Gallery',
        description: 'Contemporary works from renowned artists',
        route: '/exhibits/modern-art-gallery',
      },
      {
        id: '3',
        title: 'Natural History',
        description: 'Discover fossils, minerals, and wildlife specimens',
        route: '/exhibits/natural-history',
      },
    ];
    await storageService.saveExhibits(demoMuseums as any);
    setMuseums(demoMuseums);
    console.log('Museums loaded:', demoMuseums);
  };

  const renderItem = ({ item }: { item: Museum }) => (
    <Pressable
      style={styles.card}
      onPress={() => handleNavigation(item.route)}
    >
      <Text style={styles.cardTitle}>{item.title}</Text>
      <Text style={styles.cardDescription}>{item.description}</Text>
      <Text style={styles.arrow}>→</Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.container}>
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
    fontWeight: 'bold',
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
