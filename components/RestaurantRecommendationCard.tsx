/**
 * Restaurant Recommendation Card
 *
 * Context-rich card for itinerary-based restaurant recommendations.
 * Shows: timing, route fit, signature dishes, local tips, ratings.
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, Pressable, TouchableOpacity } from 'react-native';
import { EnhancedRestaurant } from '../types';
import { router } from 'expo-router';
import ScoreBreakdownModal from './ScoreBreakdownModal';
import { getMealTimeLabel } from '../utils/mealTimeUtils';

interface Props {
  recommendation: EnhancedRestaurant;
  cityId: string;
}

function RestaurantRecommendationCardComponent({ recommendation, cityId }: Props) {
  const [showScoreModal, setShowScoreModal] = useState(false);

  function handlePress() {
    router.push(`/cities/${cityId}/restaurants/${recommendation.id}`);
  }

  // Use cached score breakdown (calculated during ranking for performance)
  const scoreBreakdown = recommendation.scoreBreakdown || {
    quality: 0,
    authenticity: 0,
    convenience: 0,
    timing: 0,
    curation: 0,
    total: recommendation.contextScore
  };

  // Calculate context badge color based on walk time
  const getBadgeColor = (walkTime: number) => {
    if (walkTime <= 5) return '#34C759'; // Green - very close
    if (walkTime <= 10) return '#007AFF'; // Blue - close
    return '#FF9500'; // Orange - moderate distance
  };

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed
      ]}
      onPress={handlePress}
    >
      {/* Image with context badge overlay */}
      <View style={styles.imageContainer}>
        {recommendation.imageUrl ? (
          <Image
            source={{ uri: recommendation.imageUrl }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]}>
            <Text style={styles.imagePlaceholderText}>🍽️</Text>
          </View>
        )}

        {/* Context badge - timing and position */}
        <View
          style={[
            styles.contextBadge,
            { backgroundColor: getBadgeColor(recommendation.routeContext.walkTime) }
          ]}
        >
          <Text style={styles.contextBadgeText}>
            {getMealTimeLabel(recommendation.mealType)}
          </Text>
        </View>

        {/* Tourist trap indicators */}
        {recommendation.insights && recommendation.insights.touristTrapAnalysis.score >= 70 && (
          <View style={styles.severeWarningBadge}>
            <Text style={styles.severeWarningText}>🚨 TOURIST TRAP</Text>
          </View>
        )}
        {recommendation.insights && recommendation.insights.touristTrapAnalysis.score > 50 && recommendation.insights.touristTrapAnalysis.score < 70 && (
          <View style={styles.warningBadge}>
            <Text style={styles.warningBadgeText}>⚠️</Text>
          </View>
        )}

        {/* AI data validation warning (dev mode only) */}
        {__DEV__ && recommendation.validationWarning && (
          <View style={styles.validationBadge}>
            <Text style={styles.validationBadgeText}>⚠️ AI data unverified</Text>
          </View>
        )}
      </View>

      {/* Content */}
      <View style={styles.content}>
        {/* Meal type and score badges row */}
        <View style={styles.badgeRow}>
          {/* Meal type badge */}
          <View style={styles.mealTypeBadge}>
            <Text style={styles.mealTypeText}>
              {recommendation.mealType === 'breakfast' ? '☀️ BREAKFAST' :
               recommendation.mealType === 'lunch' ? '🍽️ LUNCH' :
               recommendation.mealType === 'dinner' ? '🌙 DINNER' : '☕ SNACK'}
            </Text>
          </View>

          {/* Score badge (tappable) */}
          <TouchableOpacity
            style={styles.scoreBadge}
            onPress={() => setShowScoreModal(true)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={styles.scoreValue}>{Math.round(recommendation.contextScore)}</Text>
            <Text style={styles.scoreInfo}>ⓘ</Text>
          </TouchableOpacity>
        </View>

        {/* Header: Name + Rating */}
        <View style={styles.header}>
          <Text style={styles.name} numberOfLines={1}>
            {recommendation.name}
          </Text>
          <View style={styles.ratingContainer}>
            <Text style={styles.rating}>{recommendation.rating.toFixed(1)}</Text>
            <Text style={styles.ratingStar}>★</Text>
          </View>
        </View>

        {/* Route fit description */}
        <View style={styles.routeFit}>
          <Text style={styles.routeFitIcon}>📍</Text>
          <Text style={styles.routeFitText} numberOfLines={2}>
            {recommendation.routeContext.routeFit}
          </Text>
        </View>

        {/* Address for verification */}
        <View style={styles.addressSection}>
          <Text style={styles.addressLabel}>Address:</Text>
          <Text style={styles.addressText} numberOfLines={2}>
            {recommendation.address}
          </Text>
        </View>

        {/* Signature dish (if available) */}
        {recommendation.insights?.signatureDish && (
          <View style={styles.dishSection}>
            <Text style={styles.dishLabel}>Famous for:</Text>
            <View style={styles.dishInfo}>
              <Text style={styles.dishName} numberOfLines={1}>
                {recommendation.insights.signatureDish.name}
              </Text>
              {recommendation.insights.signatureDish.price &&
               recommendation.insights.signatureDish.price !== 'unknown' && (
                <Text style={styles.dishPrice}>{recommendation.insights.signatureDish.price}</Text>
              )}
            </View>
          </View>
        )}

        {/* Local tip (if available) */}
        {recommendation.insights?.localTip && (
          <View style={styles.tipSection}>
            <Text style={styles.tipIcon}>💡</Text>
            <Text style={styles.tipText} numberOfLines={2}>
              {recommendation.insights.localTip}
            </Text>
          </View>
        )}

        {/* Cuisine tags */}
        <View style={styles.cuisines}>
          {recommendation.cuisineTypes.slice(0, 3).map((cuisine) => (
            <View key={cuisine} style={styles.cuisineChip}>
              <Text style={styles.cuisineText}>{cuisine}</Text>
            </View>
          ))}
        </View>

        {/* Context score indicator (for debugging) */}
        {__DEV__ && (
          <View style={styles.debugInfo}>
            <Text style={styles.debugText}>
              Score: {recommendation.contextScore} | Tourist: {recommendation.insights?.touristTrapAnalysis.score || 'N/A'} | Source: {recommendation.insights?.source || 'unknown'}
            </Text>
            <Text style={styles.debugText}>
              Coords: ({recommendation.coordinates.latitude.toFixed(4)}, {recommendation.coordinates.longitude.toFixed(4)}) | Walk: {recommendation.routeContext.walkTime}min
            </Text>
            <Text style={styles.debugText}>
              Nearest: {recommendation.routeContext.nearbyAttraction} ({recommendation.routeContext.position})
            </Text>
          </View>
        )}
      </View>

      {/* Score breakdown modal */}
      <ScoreBreakdownModal
        visible={showScoreModal}
        onClose={() => setShowScoreModal(false)}
        restaurant={recommendation}
        scoreBreakdown={scoreBreakdown}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  cardPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }]
  },
  imageContainer: {
    position: 'relative',
    width: '100%',
    height: 180
  },
  image: {
    width: '100%',
    height: '100%'
  },
  imagePlaceholder: {
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center'
  },
  imagePlaceholderText: {
    fontSize: 48
  },
  contextBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2
  },
  contextBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600'
  },
  warningBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.9)'
  },
  warningBadgeText: {
    fontSize: 16
  },
  severeWarningBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 59, 48, 0.95)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 3
  },
  severeWarningText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
    textTransform: 'uppercase',
    letterSpacing: 0.5
  },
  validationBadge: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 149, 0, 0.95)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 3
  },
  validationBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#fff',
    letterSpacing: 0.3
  },
  content: {
    padding: 14
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  mealTypeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    borderWidth: 1,
    borderColor: '#d0d0d0'
  },
  mealTypeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#555',
    textTransform: 'uppercase',
    letterSpacing: 0.5
  },
  scoreBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#e3f2fd',
    borderWidth: 1,
    borderColor: '#007AFF'
  },
  scoreValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#007AFF',
    marginRight: 4
  },
  scoreInfo: {
    fontSize: 12,
    color: '#007AFF',
    opacity: 0.7
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8
  },
  name: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginRight: 8
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9f9f9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6
  },
  rating: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginRight: 2
  },
  ratingStar: {
    fontSize: 14,
    color: '#FFB800'
  },
  routeFit: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: '#f5f9ff',
    borderRadius: 6
  },
  routeFitIcon: {
    fontSize: 14,
    marginRight: 6
  },
  routeFitText: {
    flex: 1,
    fontSize: 13,
    color: '#007AFF',
    fontWeight: '500'
  },
  addressSection: {
    marginBottom: 10,
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: '#f9f9f9',
    borderRadius: 6,
    borderLeftWidth: 2,
    borderLeftColor: '#666'
  },
  addressLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#999',
    textTransform: 'uppercase',
    marginBottom: 3
  },
  addressText: {
    fontSize: 12,
    color: '#333',
    lineHeight: 16
  },
  dishSection: {
    marginBottom: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: '#fff8f0',
    borderRadius: 6,
    borderLeftWidth: 3,
    borderLeftColor: '#FF9500'
  },
  dishLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#999',
    textTransform: 'uppercase',
    marginBottom: 4
  },
  dishInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  dishName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginRight: 8
  },
  dishPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FF9500'
  },
  tipSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: '#f0fff4',
    borderRadius: 6
  },
  tipIcon: {
    fontSize: 14,
    marginRight: 6,
    marginTop: 1
  },
  tipText: {
    flex: 1,
    fontSize: 12,
    color: '#2E7D32',
    lineHeight: 16
  },
  cuisines: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4
  },
  cuisineChip: {
    backgroundColor: '#f5f5f5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0'
  },
  cuisineText: {
    fontSize: 11,
    color: '#666',
    fontWeight: '500'
  },
  debugInfo: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#eee'
  },
  debugText: {
    fontSize: 10,
    color: '#999',
    fontFamily: 'monospace'
  }
});

// Memoize component to prevent unnecessary re-renders (performance optimization)
export default React.memo(RestaurantRecommendationCardComponent, (prevProps, nextProps) => {
  // Only re-render if restaurant ID or context score changed
  return (
    prevProps.recommendation.id === nextProps.recommendation.id &&
    prevProps.recommendation.contextScore === nextProps.recommendation.contextScore &&
    prevProps.cityId === nextProps.cityId
  );
});
