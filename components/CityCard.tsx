import { Text, StyleSheet, Pressable, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { City } from '../types';

interface CityCardProps {
  city: City;
  onPress?: () => void;
}

// City-specific gradient colors (placeholder for photos)
const cityGradients: Record<string, readonly [string, string]> = {
  paris: ['#667eea', '#764ba2'],
  rome: ['#f093fb', '#f5576c'],
  venice: ['#4facfe', '#00f2fe'],
};

export default function CityCard({ city, onPress }: CityCardProps) {
  const gradientColors = (cityGradients[city.id] || ['#667eea', '#764ba2']) as readonly [string, string];

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed,
      ]}
      onPress={onPress}
    >
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        {/* Dark overlay for text readability */}
        <View style={styles.overlay} />

        <View style={styles.content}>
          <Text style={styles.cityName}>{city.name}</Text>
          <Text style={styles.cityCountry}>{city.country}</Text>

          {/* Stats badges */}
          <View style={styles.badgesRow}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>🍽️ 40+ Restaurants</Text>
            </View>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>✓ Tourist-Safe</Text>
            </View>
          </View>
        </View>

        <Text style={styles.arrow}>→</Text>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 15,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
    overflow: 'hidden' as any,
  },
  cardPressed: {
    opacity: 0.9,
  },
  gradient: {
    height: 200,
    justifyContent: 'flex-end',
    padding: 20,
    position: 'relative' as any,
  },
  overlay: {
    position: 'absolute' as any,
    bottom: 0,
    left: 0,
    right: 0,
    height: '60%' as any,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  content: {
    zIndex: 1,
  },
  cityName: {
    fontSize: 28,
    fontWeight: '700' as any,
    marginBottom: 4,
    color: '#fff',
  },
  cityCountry: {
    fontSize: 16,
    color: '#fff',
    marginBottom: 12,
    opacity: 0.9,
  },
  badgesRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap' as any,
  },
  badge: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600' as any,
    color: '#fff',
  },
  arrow: {
    position: 'absolute' as any,
    right: 20,
    top: 20,
    fontSize: 28,
    color: '#fff',
  },
});
