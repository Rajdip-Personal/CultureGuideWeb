import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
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
      {/* Hero Section */}
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <Text style={styles.heroTitle}>Discover Authentic Experiences</Text>
        <Text style={styles.heroSubtitle}>AI-powered recommendations for travelers</Text>
      </LinearGradient>

      {/* Stats Bar */}
      <View style={styles.statsBar}>
        <View style={styles.statItem}>
          <Text style={styles.statIcon}>🌍</Text>
          <Text style={styles.statText}>{countries.length} {countries.length === 1 ? 'Country' : 'Countries'}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statIcon}>🏙️</Text>
          <Text style={styles.statText}>{cities.length} {cities.length === 1 ? 'City' : 'Cities'}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statIcon}>🍽️</Text>
          <Text style={styles.statText}>1,200+ Restaurants</Text>
        </View>
      </View>

      <FlatList
        data={countries}
        renderItem={renderCountryCard}
        keyExtractor={(item) => item.code}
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
  hero: {
    height: 180,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  heroTitle: {
    fontSize: 32,
    fontWeight: '700' as any,
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
  },
  heroSubtitle: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
    opacity: 0.95,
  },
  statsBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingVertical: 16,
    paddingHorizontal: 20,
    justifyContent: 'space-around',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginBottom: 8,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statIcon: {
    fontSize: 20,
  },
  statText: {
    fontSize: 13,
    fontWeight: '600' as any,
    color: '#333',
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#e0e0e0',
  },
  listContent: {
    padding: 15,
  },
  card: {
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 24,
    marginBottom: 15,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    minHeight: 140,
  },
  flag: {
    fontSize: 64,
    marginRight: 20,
  },
  cardContent: {
    flex: 1,
  },
  countryName: {
    fontSize: 32,
    fontWeight: '700' as any,
    marginBottom: 8,
    color: '#333',
  },
  cityCount: {
    fontSize: 15,
    color: '#007AFF',
    fontWeight: '600' as any,
  },
  arrow: {
    fontSize: 28,
    color: '#007AFF',
  },
});
