import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { cities } from '../../../data/cities';

export default function CityHubScreen() {
  const { cityId } = useLocalSearchParams<{ cityId: string }>();
  const city = cities.find((c) => c.id === cityId);

  if (!city) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>City not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const cityGradients: Record<string, readonly [string, string]> = {
    paris: ['#667eea', '#764ba2'],
    rome: ['#f093fb', '#f5576c'],
    venice: ['#4facfe', '#00f2fe'],
  };

  const gradientColors = (cityGradients[cityId] || ['#667eea', '#764ba2']) as readonly [string, string];

  const QuickActionCard = ({ icon, title, description, onPress }: any) => (
    <Pressable
      style={({ pressed }) => [
        styles.actionCard,
        pressed && { opacity: 0.7 },
      ]}
      onPress={onPress}
    >
      <Text style={styles.actionIcon}>{icon}</Text>
      <View style={styles.actionContent}>
        <Text style={styles.actionTitle}>{title}</Text>
        <Text style={styles.actionDesc}>{description}</Text>
      </View>
      <Text style={styles.actionArrow}>→</Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        {/* Hero Section */}
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <View style={styles.heroOverlay} />
          <View style={styles.heroContent}>
            <Text style={styles.heroCity}>{city.name}</Text>
            <Text style={styles.heroCountry}>{city.country}</Text>
            <Text style={styles.heroDate}>
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </Text>
          </View>
        </LinearGradient>

        {/* Quick Actions */}
        <View style={styles.actionsContainer}>
          <Text style={styles.actionsTitle}>What would you like to do?</Text>

          <QuickActionCard
            icon="📅"
            title="Create Today's Itinerary"
            description="Plan your day and get restaurant recommendations along your route"
            onPress={() => router.push(`/cities/${cityId}/itinerary` as any)}
          />

          <QuickActionCard
            icon="🍽️"
            title="Find Restaurants Nearby"
            description="Discover authentic local cuisine filtered for your preferences"
            onPress={() => router.push(`/cities/${cityId}/restaurants` as any)}
          />

          <QuickActionCard
            icon="🏛️"
            title="Explore Museum Exhibits"
            description="Browse world-class art collections and exhibitions"
            onPress={() => router.push(`/cities/${cityId}/exhibits` as any)}
          />
        </View>

        {/* Local Insights */}
        <View style={styles.insightsBox}>
          <Text style={styles.insightsTitle}>💡 Local Insights</Text>
          <Text style={styles.insightsText}>
            Best time to visit: Morning (9-11 AM){'\n'}
            {cityId === 'venice' && 'Try bacaro bars for authentic Venetian small plates'}
            {cityId === 'paris' && 'Visit museums on weekdays to avoid weekend crowds'}
            {cityId === 'rome' && 'Book Colosseum tickets in advance online'}
          </Text>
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
  hero: {
    height: 220,
    justifyContent: 'flex-end',
    padding: 24,
    position: 'relative' as any,
  },
  heroOverlay: {
    position: 'absolute' as any,
    bottom: 0,
    left: 0,
    right: 0,
    height: '50%' as any,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  heroContent: {
    zIndex: 1,
  },
  heroCity: {
    fontSize: 36,
    fontWeight: '700' as any,
    color: '#fff',
    marginBottom: 4,
  },
  heroCountry: {
    fontSize: 18,
    color: '#fff',
    opacity: 0.9,
    marginBottom: 8,
  },
  heroDate: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.8,
  },
  actionsContainer: {
    padding: 20,
  },
  actionsTitle: {
    fontSize: 22,
    fontWeight: '700' as any,
    color: '#333',
    marginBottom: 16,
  },
  actionCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    minHeight: 120,
  },
  actionIcon: {
    fontSize: 48,
    marginRight: 16,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 20,
    fontWeight: '700' as any,
    color: '#333',
    marginBottom: 6,
  },
  actionDesc: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  actionArrow: {
    fontSize: 28,
    color: '#007AFF',
    marginLeft: 12,
  },
  insightsBox: {
    backgroundColor: '#fff',
    margin: 20,
    marginTop: 0,
    padding: 20,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#FF9500',
  },
  insightsTitle: {
    fontSize: 18,
    fontWeight: '700' as any,
    color: '#333',
    marginBottom: 12,
  },
  insightsText: {
    fontSize: 15,
    color: '#666',
    lineHeight: 22,
  },
});
