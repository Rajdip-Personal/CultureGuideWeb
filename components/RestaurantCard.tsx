/**
 * RestaurantCard Component
 *
 * Displays restaurant information in list view.
 * Shows: name, rating, reviews, distance, cuisine, price, open status
 */

import { View, Text, StyleSheet, Pressable, Image } from 'react-native';
import { Restaurant, DietaryPreferences } from '../types';
import { formatDistance } from '../services/locationService';

interface RestaurantCardProps {
  restaurant: Restaurant;
  userPreferences: DietaryPreferences;
  onPress: () => void;
}

export default function RestaurantCard({
  restaurant,
  userPreferences,
  onPress,
}: RestaurantCardProps) {
  // Count safe dishes for user's active preferences
  const safeDishesCount = countSafeDishes(restaurant, userPreferences);
  const hasActivePref = hasActiveDietaryPreferences(userPreferences);

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed,
      ]}
      onPress={onPress}
    >
      {restaurant.imageUrl && (
        <Image
          source={{ uri: restaurant.imageUrl }}
          style={styles.image}
          resizeMode="cover"
        />
      )}

      <View style={styles.content}>
        <Text style={styles.name} numberOfLines={1}>
          {restaurant.name}
        </Text>

        <View style={styles.ratingRow}>
          <Text style={styles.rating}>
            {restaurant.rating.toFixed(1)} ★
          </Text>
          <Text style={styles.reviews}>({restaurant.reviewCount} reviews)</Text>
        </View>

        {restaurant.cuisineTypes.length > 0 && (
          <View style={styles.cuisineRow}>
            {restaurant.cuisineTypes.slice(0, 3).map((cuisine, index) => (
              <View key={cuisine} style={styles.cuisineChip}>
                <Text style={styles.cuisineText}>{cuisine}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.bottomRow}>
          <View style={styles.leftInfo}>
            {restaurant.distance !== undefined && (
              <Text style={styles.distance}>
                {formatDistance(restaurant.distance)} away
              </Text>
            )}
            <Text style={styles.price}>
              {'$'.repeat(restaurant.priceLevel || 2)}
            </Text>
          </View>

          <View style={styles.rightInfo}>
            <View
              style={[
                styles.statusBadge,
                restaurant.isOpenNow ? styles.statusOpen : styles.statusClosed,
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  restaurant.isOpenNow
                    ? styles.statusTextOpen
                    : styles.statusTextClosed,
                ]}
              >
                {restaurant.isOpenNow ? 'Open' : 'Closed'}
              </Text>
            </View>
          </View>
        </View>

        {hasActivePref && safeDishesCount > 0 && (
          <View style={styles.safeDishBadge}>
            <Text style={styles.safeDishText}>
              {safeDishesCount} safe dish{safeDishesCount !== 1 ? 'es' : ''} for you
            </Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

function countSafeDishes(
  restaurant: Restaurant,
  preferences: DietaryPreferences
): number {
  let count = 0;

  if (preferences.vegetarian && restaurant.safeDishes.vegetarian.length > 0) {
    count += restaurant.safeDishes.vegetarian.length;
  }
  if (preferences.vegan && restaurant.safeDishes.vegan.length > 0) {
    count += restaurant.safeDishes.vegan.length;
  }
  if (preferences.glutenFree && restaurant.safeDishes.glutenFree.length > 0) {
    count += restaurant.safeDishes.glutenFree.length;
  }
  if (preferences.dairyFree && restaurant.safeDishes.dairyFree.length > 0) {
    count += restaurant.safeDishes.dairyFree.length;
  }
  if (preferences.nutAllergies && restaurant.safeDishes.nutFree.length > 0) {
    count += restaurant.safeDishes.nutFree.length;
  }
  if (preferences.noBeef && restaurant.safeDishes.noBeef.length > 0) {
    count += restaurant.safeDishes.noBeef.length;
  }
  if (preferences.halal && restaurant.safeDishes.halal.length > 0) {
    count += restaurant.safeDishes.halal.length;
  }
  if (preferences.kosher && restaurant.safeDishes.kosher.length > 0) {
    count += restaurant.safeDishes.kosher.length;
  }

  return count;
}

function hasActiveDietaryPreferences(preferences: DietaryPreferences): boolean {
  return (
    preferences.vegetarian ||
    preferences.vegan ||
    preferences.glutenFree ||
    preferences.dairyFree ||
    preferences.nutAllergies ||
    preferences.noBeef ||
    preferences.halal ||
    preferences.kosher
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 10,
    marginHorizontal: 15,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
  },
  cardPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  image: {
    width: '100%',
    height: 150,
    backgroundColor: '#f0f0f0',
  },
  content: {
    padding: 15,
  },
  name: {
    fontSize: 18,
    fontWeight: '700' as any,
    color: '#333',
    marginBottom: 6,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  rating: {
    fontSize: 15,
    fontWeight: '600' as any,
    color: '#FFB800',
    marginRight: 6,
  },
  reviews: {
    fontSize: 13,
    color: '#666',
  },
  cuisineRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 10,
  },
  cuisineChip: {
    backgroundColor: '#f0f8ff',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginRight: 6,
    marginBottom: 4,
  },
  cuisineText: {
    fontSize: 12,
    color: '#007AFF',
    fontWeight: '500' as any,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  leftInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  distance: {
    fontSize: 13,
    color: '#666',
    marginRight: 12,
  },
  price: {
    fontSize: 14,
    color: '#333',
    fontWeight: '600' as any,
  },
  rightInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusOpen: {
    backgroundColor: '#e8f5e9',
  },
  statusClosed: {
    backgroundColor: '#ffebee',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600' as any,
  },
  statusTextOpen: {
    color: '#2e7d32',
  },
  statusTextClosed: {
    color: '#c62828',
  },
  safeDishBadge: {
    marginTop: 10,
    backgroundColor: '#fff3e0',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  safeDishText: {
    fontSize: 12,
    color: '#e65100',
    fontWeight: '500' as any,
  },
});
