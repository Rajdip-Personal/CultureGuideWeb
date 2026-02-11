import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cities } from '../data/cities';
import { City } from '../types';
import { storageService } from '../services/storageService';
import CityCard from '../components/CityCard';

export default function HomeScreen() {
  console.log('HomeScreen loaded - City Selection');

  const handleCitySelect = async (city: City) => {
    console.log('City selected:', city.name);
    try {
      // Save selected city
      await storageService.saveSelectedCity(city.id);
      // Navigate to city hub
      router.push(`/cities/${city.id}` as any);
      console.log('Navigation successful');
    } catch (error) {
      console.error('City selection error:', error);
    }
  };

  const renderCityCard = ({ item }: { item: City }) => (
    <CityCard
      city={item}
      onPress={() => handleCitySelect(item)}
    />
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Select Your City</Text>
        <Text style={styles.subtitle}>Choose a city to explore museums, artworks, and restaurants</Text>
      </View>

      <FlatList
        data={cities}
        renderItem={renderCityCard}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
      />

      <View style={styles.infoBox}>
        <Text style={styles.infoText}>
          More cities coming soon: London, New York, Amsterdam
        </Text>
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
    lineHeight: 22,
  },
  listContent: {
    padding: 15,
  },
  infoBox: {
    backgroundColor: '#f0f8ff',
    padding: 15,
    margin: 15,
    borderRadius: 10,
  },
  infoText: {
    fontSize: 13,
    color: '#666',
    textAlign: 'center',
    lineHeight: 18,
  },
});
