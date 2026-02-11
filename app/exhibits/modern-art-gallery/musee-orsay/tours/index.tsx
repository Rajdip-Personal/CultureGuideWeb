import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, router } from 'expo-router';
import { useState, useEffect } from 'react';
import { museeOrsayArtworks } from '../../../../../data/artworks/museeOrsay';
import TourCard from '../../../../../components/TourCard';
import { storageService } from '../../../../../services/storageService';
import { Tour } from '../../../../../types';

export default function ToursListScreen() {
  const [tours, setTours] = useState<Tour[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTours();
  }, []);

  const loadTours = async () => {
    try {
      const allTours = await storageService.getTours();
      // Filter tours for this museum
      const museumTours = allTours.filter((t) => t.museumId === 'musee-orsay');
      setTours(museumTours);
    } catch (error) {
      console.error('Error loading tours:', error);
      Alert.alert('Error', 'Failed to load tours');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNewTour = () => {
    router.push('/exhibits/modern-art-gallery/musee-orsay/tours/builder' as any);
  };

  const handleTourPress = (tour: Tour) => {
    router.push(`/exhibits/modern-art-gallery/musee-orsay/tours/${tour.id}` as any);
  };

  const handleDeleteTour = async (tour: Tour) => {
    Alert.alert(
      'Delete Tour',
      `Are you sure you want to delete "${tour.name}"?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await storageService.deleteTour(tour.id);
              await loadTours(); // Reload tours
              Alert.alert('Success', 'Tour deleted');
            } catch (error) {
              Alert.alert('Error', 'Failed to delete tour');
            }
          },
        },
      ]
    );
  };

  const renderTourCard = ({ item }: { item: Tour }) => (
    <TourCard
      tour={item}
      artworks={museeOrsayArtworks}
      onPress={() => handleTourPress(item)}
      onDelete={() => handleDeleteTour(item)}
    />
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyTitle}>No Tours Yet</Text>
      <Text style={styles.emptyText}>
        Create your first personalized tour by selecting artworks you'd like to see.
      </Text>
      <TouchableOpacity style={styles.emptyButton} onPress={handleCreateNewTour}>
        <Text style={styles.emptyButtonText}>Create Your First Tour</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen
        options={{
          title: 'My Tours',
          headerShown: true,
          headerBackTitle: 'Back',
        }}
      />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>My Tours</Text>
          <Text style={styles.subtitle}>
            {tours.length} {tours.length === 1 ? 'tour' : 'tours'} saved
          </Text>
        </View>

        <TouchableOpacity style={styles.createButton} onPress={handleCreateNewTour}>
          <Text style={styles.createButtonText}>+ New Tour</Text>
        </TouchableOpacity>
      </View>

      {/* Tours list */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading tours...</Text>
        </View>
      ) : (
        <FlatList
          data={tours}
          renderItem={renderTourCard}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.listContent,
            tours.length === 0 && styles.listContentEmpty,
          ]}
          ListEmptyComponent={renderEmpty}
        />
      )}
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '700' as any,
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
  createButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600' as any,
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
  listContent: {
    padding: 15,
  },
  listContentEmpty: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700' as any,
    color: '#333',
    marginBottom: 15,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 30,
  },
  emptyButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 14,
    paddingHorizontal: 30,
    borderRadius: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  emptyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700' as any,
  },
});
