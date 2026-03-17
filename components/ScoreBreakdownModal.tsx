/**
 * Score Breakdown Modal (v4)
 *
 * Displays detailed breakdown of restaurant context score.
 * v4: Quality (25pts) + Authenticity (20pts) + Convenience (43pts) + Timing (15pts) + Curation (5pts) + Accessibility (2pts)
 * Total: 0-110 pts (convenience is now 39% of total to emphasize walkability)
 */

import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Animated,
  Dimensions
} from 'react-native';
import { EnhancedRestaurant } from '../types';

interface ScoreBreakdown {
  quality: number;      // 0-25 (v4: reduced from 30)
  authenticity: number; // 0-20 (v4: reduced from 25)
  convenience: number;  // 0-43 (v4: increased from 33, now 39% of total)
  timing: number;       // 0-15
  curation: number;     // 0-5
  total: number;        // 0-110 (v4: increased from 100)
}

interface Props {
  visible: boolean;
  onClose: () => void;
  restaurant: EnhancedRestaurant;
  scoreBreakdown: ScoreBreakdown;
}

export default function ScoreBreakdownModal({
  visible,
  onClose,
  restaurant,
  scoreBreakdown
}: Props) {
  // Animation for modal slide-up
  const slideAnim = React.useRef(new Animated.Value(Dimensions.get('window').height)).current;
  const opacityAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (visible) {
      // Slide up and fade in
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true
        })
      ]).start();
    } else {
      // Slide down and fade out
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: Dimensions.get('window').height,
          duration: 250,
          useNativeDriver: true
        }),
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true
        })
      ]).start();
    }
  }, [visible]);

  function handleClose() {
    // Animate out before closing
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: Dimensions.get('window').height,
        duration: 250,
        useNativeDriver: true
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true
      })
    ]).start(() => {
      onClose();
    });
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={handleClose}
    >
      <TouchableWithoutFeedback onPress={handleClose}>
        <Animated.View style={[styles.overlay, { opacity: opacityAnim }]}>
          <TouchableWithoutFeedback>
            <Animated.View
              style={[
                styles.modalContainer,
                { transform: [{ translateY: slideAnim }] }
              ]}
            >
              {/* Header */}
              <View style={styles.header}>
                <Text style={styles.title}>Restaurant Score Breakdown</Text>
                <TouchableOpacity
                  onPress={handleClose}
                  style={styles.closeButton}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Text style={styles.closeButtonText}>✕</Text>
                </TouchableOpacity>
              </View>

              {/* Restaurant Name */}
              <View style={styles.restaurantInfo}>
                <Text style={styles.restaurantName} numberOfLines={1}>
                  {restaurant.name}
                </Text>
              </View>

              {/* Total Score (v4: max 110) */}
              <View style={styles.totalScoreSection}>
                <View style={styles.totalScoreHeader}>
                  <Text style={styles.totalScoreLabel}>Total Score</Text>
                  <Text style={styles.totalScoreValue}>
                    {scoreBreakdown.total}/110
                  </Text>
                </View>
                <ProgressBar
                  value={scoreBreakdown.total}
                  maxValue={110}
                  color="#007AFF"
                />
                <Text style={styles.totalScorePercentage}>
                  {Math.round((scoreBreakdown.total / 110) * 100)}%
                </Text>
              </View>

              {/* Score Components (v4: updated max points) */}
              <View style={styles.componentsSection}>
                {/* Quality (v4: max 25, was 30) */}
                <ScoreComponent
                  label="Quality"
                  maxPoints={25}
                  currentPoints={scoreBreakdown.quality}
                  explanation={`${restaurant.rating.toFixed(1)}★ rating with ${restaurant.reviewCount.toLocaleString()} reviews`}
                  color="#007AFF"
                />

                {/* Authenticity (v4: max 20, was 25) */}
                <ScoreComponent
                  label="Authenticity"
                  maxPoints={20}
                  currentPoints={scoreBreakdown.authenticity}
                  explanation={getAuthenticityExplanation(restaurant.insights?.touristTrapAnalysis.score)}
                  color="#007AFF"
                />

                {/* Convenience (v4: max 43, was 25 - now 39% of total) */}
                <ScoreComponent
                  label="Convenience"
                  maxPoints={43}
                  currentPoints={scoreBreakdown.convenience}
                  explanation={`${restaurant.routeContext.walkTime} min walk from your route`}
                  color="#007AFF"
                />

                {/* Timing (unchanged at max 15) */}
                <ScoreComponent
                  label="Timing"
                  maxPoints={15}
                  currentPoints={scoreBreakdown.timing}
                  explanation={getTimingExplanation(restaurant.isOpenNow, restaurant.mealType)}
                  color="#007AFF"
                />

                {/* Curation (unchanged at max 5) */}
                <ScoreComponent
                  label="Curation"
                  maxPoints={5}
                  currentPoints={scoreBreakdown.curation}
                  explanation={getCurationExplanation(restaurant.insights?.source)}
                  color="#007AFF"
                />
              </View>

              {/* Footer note (v4: updated to mention accessibility bonus) */}
              <View style={styles.footer}>
                <Text style={styles.footerText}>
                  Higher scores indicate better match for your itinerary. Accessibility bonus (+2 pts for no reservation required) included in total.
                </Text>
              </View>
            </Animated.View>
          </TouchableWithoutFeedback>
        </Animated.View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

// Helper: Progress Bar Component
function ProgressBar({
  value,
  maxValue,
  color
}: {
  value: number;
  maxValue: number;
  color: string;
}) {
  const percentage = Math.min((value / maxValue) * 100, 100);

  return (
    <View style={styles.progressBarContainer}>
      <View style={[styles.progressBarFill, { width: `${percentage}%`, backgroundColor: color }]} />
    </View>
  );
}

// Helper: Individual Score Component
function ScoreComponent({
  label,
  maxPoints,
  currentPoints,
  explanation,
  color
}: {
  label: string;
  maxPoints: number;
  currentPoints: number;
  explanation: string;
  color: string;
}) {
  const percentage = Math.round((currentPoints / maxPoints) * 100);

  return (
    <View style={styles.scoreComponent}>
      <View style={styles.scoreComponentHeader}>
        <Text style={styles.scoreComponentLabel}>
          {label} ({maxPoints} pts)
        </Text>
        <Text style={styles.scoreComponentValue}>
          {Math.round(currentPoints)}/{maxPoints}
        </Text>
      </View>
      <Text style={styles.scoreComponentExplanation}>{explanation}</Text>
      <ProgressBar value={currentPoints} maxValue={maxPoints} color={color} />
      <Text style={styles.scoreComponentPercentage}>{percentage}%</Text>
    </View>
  );
}

// Helper functions for explanations
function getAuthenticityExplanation(touristTrapScore?: number): string {
  if (!touristTrapScore) return 'No tourist trap data available';

  if (touristTrapScore < 30) {
    return 'Authentic local spot, not a tourist trap';
  } else if (touristTrapScore < 50) {
    return 'Mostly local, some tourist appeal';
  } else if (touristTrapScore < 70) {
    return 'Popular with tourists';
  } else {
    return 'Tourist trap - proceed with caution';
  }
}

function getTimingExplanation(isOpenNow: boolean, mealType?: string): string {
  if (!mealType) return 'Timing information not available';

  const mealTypeLabel = mealType === 'breakfast' ? 'breakfast spot' :
                        mealType === 'lunch' ? 'lunch spot' :
                        mealType === 'dinner' ? 'dinner spot' : 'snack spot';

  if (isOpenNow) {
    return `Open now and matches meal type (${mealTypeLabel})`;
  } else {
    return `Timing may not be ideal for ${mealType}`;
  }
}

function getCurationExplanation(source?: 'manual' | 'ai' | 'cache'): string {
  if (source === 'manual') {
    return 'Manually curated by local experts';
  } else if (source === 'ai') {
    return 'AI-generated based on reviews';
  } else if (source === 'cache') {
    return 'Cached from previous recommendations';
  } else {
    return 'Algorithmically selected';
  }
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end'
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
    paddingBottom: 40,
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0'
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333'
  },
  closeButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center'
  },
  closeButtonText: {
    fontSize: 18,
    color: '#666',
    fontWeight: '600'
  },
  restaurantInfo: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12
  },
  restaurantName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333'
  },
  totalScoreSection: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#f8f9fa',
    marginBottom: 16
  },
  totalScoreHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8
  },
  totalScoreLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333'
  },
  totalScoreValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#007AFF'
  },
  totalScorePercentage: {
    fontSize: 12,
    color: '#666',
    textAlign: 'right',
    marginTop: 4
  },
  componentsSection: {
    paddingHorizontal: 20
  },
  scoreComponent: {
    marginBottom: 20
  },
  scoreComponentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4
  },
  scoreComponentLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333'
  },
  scoreComponentValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#007AFF'
  },
  scoreComponentExplanation: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
    lineHeight: 16
  },
  scoreComponentPercentage: {
    fontSize: 11,
    color: '#999',
    textAlign: 'right',
    marginTop: 2
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    overflow: 'hidden'
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0'
  },
  footerText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    lineHeight: 16
  }
});
