import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cities } from '../../data/cities';
import { City } from '../../types';
import { storageService } from '../../services/storageService';
import CityCard from '../../components/CityCard';

export default function CountryCitiesScreen() {
  const { countryCode } = useLocalSearchParams<{ countryCode: string }>();

  // Filter cities by country
  const countryCities = cities.filter(city =>
    city.country.toLowerCase().replace(/\s+/g, '-') === countryCode
  );

  const countryName = countryCities[0]?.country || 'Unknown';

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
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>← Countries</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Cities in {countryName}</Text>
        <Text style={styles.subtitle}>Select a city to explore</Text>
      </View>

      <FlatList
        data={countryCities}
        renderItem={renderCityCard}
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
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  backButton: {
    marginBottom: 12,
    padding: 8,
    marginLeft: -8,
  },
  backText: {
    color: '#007AFF',
    fontSize: 17,
    fontWeight: '600' as any,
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
});
