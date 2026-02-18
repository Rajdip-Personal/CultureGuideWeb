import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cities } from '../data/cities';

interface Country {
  name: string;
  code: string;
  flag: string;
  cityCount: number;
}

export default function CountriesScreen() {
  // Group cities by country
  const countries: Country[] = Array.from(
    cities.reduce((map, city) => {
      if (!map.has(city.country)) {
        map.set(city.country, {
          name: city.country,
          code: city.country.toLowerCase().replace(/\s+/g, '-'),
          flag: getCountryFlag(city.country),
          cityCount: 0
        });
      }
      const country = map.get(city.country)!;
      country.cityCount++;
      return map;
    }, new Map<string, Country>()).values()
  );

  function getCountryFlag(country: string): string {
    const flags: Record<string, string> = {
      'France': '🇫🇷',
      'Italy': '🇮🇹',
      'Spain': '🇪🇸',
      'United Kingdom': '🇬🇧',
      'Germany': '🇩🇪',
      'Netherlands': '🇳🇱',
      'USA': '🇺🇸'
    };
    return flags[country] || '🌍';
  }

  const handleCountrySelect = (country: Country) => {
    router.push(`/countries/${country.code}` as any);
  };

  const renderCountryCard = ({ item }: { item: Country }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => handleCountrySelect(item)}
      activeOpacity={0.7}
    >
      <Text style={styles.flag}>{item.flag}</Text>
      <View style={styles.cardContent}>
        <Text style={styles.countryName}>{item.name}</Text>
        <Text style={styles.cityCount}>
          {item.cityCount} {item.cityCount === 1 ? 'city' : 'cities'} available
        </Text>
      </View>
      <Text style={styles.arrow}>→</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Select Your Country</Text>
        <Text style={styles.subtitle}>Choose a country to explore cities, museums, and restaurants</Text>
      </View>

      <FlatList
        data={countries}
        renderItem={renderCountryCard}
        keyExtractor={(item) => item.code}
        contentContainerStyle={styles.listContent}
      />

      <View style={styles.infoBox}>
        <Text style={styles.infoText}>
          More countries coming soon: UK, Spain, Germany, USA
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
  card: {
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    marginBottom: 15,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  flag: {
    fontSize: 48,
    marginRight: 15,
  },
  cardContent: {
    flex: 1,
  },
  countryName: {
    fontSize: 24,
    fontWeight: '700' as any,
    marginBottom: 5,
    color: '#333',
  },
  cityCount: {
    fontSize: 14,
    color: '#007AFF',
  },
  arrow: {
    fontSize: 24,
    color: '#007AFF',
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
