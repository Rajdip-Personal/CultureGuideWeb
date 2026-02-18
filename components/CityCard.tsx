import { Text, StyleSheet, Pressable } from 'react-native';
import { City } from '../types';

interface CityCardProps {
  city: City;
  onPress?: () => void;
}

export default function CityCard({ city, onPress }: CityCardProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed,
      ]}
      onPress={onPress}
    >
      <Text style={styles.cityName}>{city.name}</Text>
      <Text style={styles.cityCountry}>{city.country}</Text>
      <Text style={styles.cityDescription}>{city.description}</Text>
      <Text style={styles.arrow}>→</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
  cardPressed: {
    opacity: 0.7,
  },
  cityName: {
    fontSize: 24,
    fontWeight: '700' as any,
    marginBottom: 5,
    color: '#333',
  },
  cityCountry: {
    fontSize: 16,
    color: '#007AFF',
    marginBottom: 10,
  },
  cityDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    paddingRight: 30,
  },
  arrow: {
    position: 'absolute' as any,
    right: 20,
    top: '50%' as any,
    fontSize: 24,
    color: '#007AFF',
  },
});
