/**
 * Itinerary Input Screen
 *
 * Allows users to enter their daily itinerary in free-form text.
 * Uses AI to parse and structure the itinerary automatically.
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Platform,
  Modal,
  Keyboard,
  KeyboardAvoidingView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router, usePathname } from 'expo-router';
import { Calendar } from 'react-native-calendars';
import { parseItineraryWithAI, getTokenUsageStats } from '../../../services/itineraryParser';
import { geocodeAttraction, clearCacheEntry } from '../../../services/geocodingService';
import { storageService } from '../../../services/storageService';
import { getRestaurantRecommendations } from '../../../services/hybridRecommendationEngine';
import { generateRoutePath, calculateDistance } from '../../../utils/routePathGenerator';
import { calculateSequentialTimes, validateTimeFormat } from '../../../utils/timeCalculator';
import { insertMealBreaks } from '../../../utils/mealBreakInserter';
import { DailyItinerary, ItineraryAttraction } from '../../../types';

export default function ItineraryInputScreen() {
  const pathname = usePathname();
  console.log('[ItineraryInput] Current pathname:', pathname);

  // Extract cityId from pathname: /cities/venice/itinerary -> venice
  const cityId = pathname.split('/')[2];
  console.log('[ItineraryInput] Extracted cityId:', cityId);

  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [showCalendar, setShowCalendar] = useState(false);
  const [itineraryText, setItineraryText] = useState('');
  const [parsedAttractions, setParsedAttractions] = useState<ItineraryAttraction[]>([]);
  const [hotelLocation, setHotelLocation] = useState<DailyItinerary['hotelLocation']>();
  const [isParsing, setIsParsing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [tokenWarning, setTokenWarning] = useState<string | undefined>();
  const [tokenStats, setTokenStats] = useState<any>(null);
  const [startTime, setStartTime] = useState('09:00'); // Default 9 AM start time

  // Venice AI generation state
  const [isGeneratingVeniceAI, setIsGeneratingVeniceAI] = useState(false);
  const [veniceGenerationProgress, setVeniceGenerationProgress] = useState<string>('');
  const [veniceGenerationCost, setVeniceGenerationCost] = useState<number>(0);

  // Load existing itinerary on mount (only once, not on every navigation)
  const [hasLoadedInitial, setHasLoadedInitial] = useState(false);

  // TODO: Remove after fix confirmed — clear bad geocoding cache for all Atlantis variants
  useEffect(() => {
    (async () => {
      // Clear all possible cached keys for the wrong Atlantis geocoding
      const variants = [
        'atlantis',
        'hotel atlantis',
        'hotel atlantis saint-germain-des-prés',
        'hotel atlantis saint-germain',
        'hôtel atlantis saint-germain-des-prés',
      ];
      let anyCleared = false;
      for (const variant of variants) {
        const cleared = await clearCacheEntry('paris', variant);
        if (cleared) {
          console.log(`[ItineraryInput] Cleared bad cache: paris:${variant}`);
          anyCleared = true;
        }
      }
      if (anyCleared) {
        // Also clear the saved itinerary so hotel gets re-geocoded on next parse
        await storageService.removeItem(`@culture_guide:itinerary:paris:2026-04-06`);
        console.log('[ItineraryInput] Cleared saved paris itinerary for re-parse');
      }
    })();
  }, []);

  useEffect(() => {
    if (!hasLoadedInitial) {
      loadItinerary();
      setHasLoadedInitial(true);
    }
  }, []);

  // Reload only when date changes (user selects different date)
  useEffect(() => {
    if (hasLoadedInitial) {
      loadItinerary();
    }
  }, [date]);

  async function loadItinerary() {
    try {
      setIsLoading(true);
      const existing = await storageService.getItinerary(date, cityId);

      if (existing && existing.attractions.length > 0) {
        // Load the original user input text if available
        // This prevents duplication and preserves the user's original format
        const savedText = await storageService.getItem(`@culture_guide:itinerary_text:${cityId}:${date}`);

        if (savedText) {
          // Use the original saved text
          setItineraryText(savedText);
        } else {
          // Fallback: Reconstruct text from existing attractions (for old data)
          const text = existing.attractions
            .map(attr => {
              if (attr.isPlaceholder) {
                return attr.notes || attr.name;
              }
              return `${attr.estimatedTime} - ${attr.name}${
                attr.estimatedDuration ? ` (${Math.round(attr.estimatedDuration / 60)} hours)` : ''
              }`;
            })
            .join('\n');
          setItineraryText(text);
        }

        setParsedAttractions(existing.attractions);
        setHotelLocation(existing.hotelLocation);
      } else {
        // Set placeholder text for new itinerary
        setItineraryText('');
      }

      // Load token stats
      const stats = await getTokenUsageStats();
      setTokenStats(stats);
    } catch (error) {
      console.error('Failed to load itinerary:', error);
      Alert.alert('Error', 'Failed to load itinerary');
    } finally {
      setIsLoading(false);
    }
  }

  function getPlaceholderText(): string {
    return `Example:
9:00 AM - Louvre Museum (2-3 hours)
12:30 PM - Lunch break
2:00 PM - Walk to Notre Dame (30 min)
3:00 PM - Notre-Dame Cathedral (1 hour)
Evening - Eiffel Tower`;
  }

  // Auto-parsing disabled - user clicks "Parse with AI" button manually

  async function handleParse() {
    if (!itineraryText.trim() || itineraryText === getPlaceholderText()) {
      return;
    }

    // Validate start time before parsing
    if (!validateTimeFormat(startTime)) {
      Alert.alert(
        'Invalid Time Format',
        'Please enter time in HH:MM format (e.g., 09:00)'
      );
      return;
    }

    console.log('[ItineraryInput] Starting parse...');
    console.log('[ItineraryInput] Start time:', startTime);
    setIsParsing(true);

    try {
      // Step 1: Parse with AI (extracts names, durations, placeholders)
      const result = await parseItineraryWithAI(itineraryText, cityId);
      console.log('[ItineraryInput] AI parsing complete:', result.attractions.length, 'attractions');

      // Extract hotel location if provided
      let extractedHotelLocation = result.hotelLocation;

      // Step 2: Geocode all attractions to get coordinates
      console.log('[ItineraryInput] Geocoding attractions...');
      const attractionsWithCoords: ItineraryAttraction[] = [];
      for (const attr of result.attractions) {
        if (attr.isPlaceholder) {
          // Skip geocoding for placeholders
          attractionsWithCoords.push(attr);
          continue;
        }

        // Skip attractions with undefined/empty names
        if (!attr.name || attr.name.trim() === '') {
          console.warn('[ItineraryInput] Skipping attraction with no name:', attr);
          continue;
        }

        const coords = await geocodeAttraction(attr.name, cityId);
        console.log(`[ItineraryInput] ${coords ? '✓' : '⚠'} Geocoded: ${attr.name}`);
        attractionsWithCoords.push({
          ...attr,
          coordinates: coords || undefined
        });
      }

      // Step 2.5: If no hotel was extracted but we have attractions, infer from first attraction
      if (!extractedHotelLocation && attractionsWithCoords.length > 0) {
        const firstAttraction = attractionsWithCoords[0];
        if (firstAttraction.coordinates) {
          extractedHotelLocation = {
            name: `Near ${firstAttraction.name}`,
            coordinates: firstAttraction.coordinates,
            source: 'inferred_from_first_attraction'
          };
          console.log('[ItineraryInput] Inferred hotel from first attraction:', firstAttraction.name);
        }
      }

      // Step 3: Calculate sequential times based on distance and start time
      console.log('[ItineraryInput] Calculating times...');
      const timedAttractions = calculateSequentialTimes(attractionsWithCoords, startTime);

      console.log('[ItineraryInput] Time calculation complete');
      console.log('[ItineraryInput] First attraction:', timedAttractions[0]?.estimatedTime);
      console.log('[ItineraryInput] Last attraction:', timedAttractions[timedAttractions.length - 1]?.estimatedTime);

      // Step 3.5: Insert meal break placeholders at appropriate time slots
      const withMealBreaks = insertMealBreaks(timedAttractions);
      console.log('[ItineraryInput] Meal breaks inserted:', withMealBreaks.length - timedAttractions.length, 'added');

      // Step 4: Update state with calculated itinerary
      setParsedAttractions(withMealBreaks);
      setHotelLocation(extractedHotelLocation);
      setTokenWarning(result.warning);

      // Update token stats
      const stats = await getTokenUsageStats();
      setTokenStats(stats);

      console.log('[ItineraryInput] Parse complete:', timedAttractions.length, 'attractions');

      Alert.alert(
        'Success',
        `Parsed ${timedAttractions.length} attractions with calculated times!`
      );
    } catch (error: any) {
      console.error('[ItineraryInput] Parse error:', error);
      Alert.alert(
        'Parse Error',
        error.message || 'Failed to parse itinerary. Please try again.'
      );
    } finally {
      setIsParsing(false);
    }
  }

  /**
   * Handle Venice AI generation in real-time
   * Triggers when saving a Venice itinerary
   */
  async function handleVeniceAIGeneration(itinerary: DailyItinerary) {
    setIsGeneratingVeniceAI(true);
    setVeniceGenerationCost(0);

    try {
      // Step 1: Generate route (without current location for planning mode)
      setVeniceGenerationProgress('Generating route...');
      const routePath = await generateRoutePath(itinerary.attractions);
      console.log('[VeniceAI] Route generated:', routePath.points.length, 'points');

      // Step 2: Generate AI recommendations for all meals
      let totalCost = 0;

      // Breakfast
      setVeniceGenerationProgress('Discovering breakfast spots...');
      const breakfastResult = await getRestaurantRecommendations(
        cityId,
        routePath,
        itinerary.attractions,
        'breakfast'
      );
      totalCost += breakfastResult.cost;

      // Lunch
      setVeniceGenerationProgress('Finding lunch restaurants...');
      const lunchResult = await getRestaurantRecommendations(
        cityId,
        routePath,
        itinerary.attractions,
        'lunch'
      );
      totalCost += lunchResult.cost;

      // Dinner
      setVeniceGenerationProgress('Analyzing dinner options...');
      const dinnerResult = await getRestaurantRecommendations(
        cityId,
        routePath,
        itinerary.attractions,
        'dinner'
      );
      totalCost += dinnerResult.cost;

      setVeniceGenerationCost(totalCost);

      // Step 3: Show completion message
      const source = breakfastResult.source;
      let message = '';

      if (source === 'ai') {
        message = `AI recommendations generated for $${totalCost.toFixed(2)}. These will be cached for 7 days to help future travelers.`;
      } else if (source === 'cache') {
        message = `Using cached recommendations from a previous traveler. No additional cost!`;
      } else {
        message = `Using manually curated recommendations. No AI cost incurred.`;
      }

      Alert.alert(
        'Venice Recommendations Ready!',
        message,
        [
          { text: 'Later', style: 'cancel' },
          {
            text: 'View Recommendations',
            onPress: () => {
              router.push(`/cities/${cityId}/restaurants`);
            }
          }
        ]
      );

    } catch (error) {
      console.error('[VeniceAI] Generation error:', error);
      Alert.alert(
        'Generation Failed',
        'Failed to generate AI recommendations. You can still view nearby restaurants.',
        [
          { text: 'OK', onPress: () => router.push(`/cities/${cityId}/restaurants`) }
        ]
      );
    } finally {
      setIsGeneratingVeniceAI(false);
      setVeniceGenerationProgress('');
    }
  }

  async function handleSave() {
    if (parsedAttractions.length === 0) {
      Alert.alert('No Itinerary', 'Please enter your itinerary first.');
      return;
    }

    console.log('[ItineraryInput] Saving itinerary...');
    setIsSaving(true);

    try {
      const itinerary: DailyItinerary = {
        id: `${cityId}-${date}`,
        date,
        cityId,
        attractions: parsedAttractions,
        hotelLocation,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      // Save the itinerary data
      await storageService.saveItinerary(itinerary);

      // Save the original user input text separately
      // This preserves the user's original format and prevents duplication on reload
      await storageService.setItem(
        `@culture_guide:itinerary_text:${cityId}:${date}`,
        itineraryText
      );

      console.log('[ItineraryInput] Saved successfully');

      // Detect Venice and trigger real-time AI generation
      if (cityId.toLowerCase().includes('venice')) {
        console.log('[ItineraryInput] Venice detected - triggering AI generation');
        setIsSaving(false); // End saving state
        await handleVeniceAIGeneration(itinerary);
        return;
      }

      // For non-Venice cities, automatically navigate to restaurant page
      console.log('[ItineraryInput] Navigating to restaurant recommendations...');
      router.push(`/cities/${cityId}/restaurants`);

    } catch (error) {
      console.error('[ItineraryInput] Save error:', error);
      Alert.alert('Error', 'Failed to save itinerary. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleClear() {
    Alert.alert(
      'Clear Itinerary',
      'This will delete your itinerary for this date. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            setItineraryText('');
            setParsedAttractions([]);
            try {
              // Delete the itinerary data
              await storageService.deleteItinerary(`${cityId}-${date}`);
              // Delete the saved original text
              await storageService.removeItem(`@culture_guide:itinerary_text:${cityId}:${date}`);
            } catch (error) {
              console.error('Failed to delete itinerary:', error);
            }
          }
        }
      ]
    );
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading itinerary...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Venice AI generation progress modal
  if (isGeneratingVeniceAI) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.modalOverlay}>
          <View style={styles.progressModal}>
            <Text style={styles.modalTitle}>🤖 Generating Recommendations</Text>

            <ActivityIndicator
              size="large"
              color="#007AFF"
              style={styles.modalSpinner}
            />

            <Text style={styles.progressText}>
              {veniceGenerationProgress || 'Preparing...'}
            </Text>

            {veniceGenerationCost > 0 && (
              <Text style={styles.costText}>
                Cost: ${veniceGenerationCost.toFixed(2)}
              </Text>
            )}

            <Text style={styles.estimateText}>
              This may take 30-60 seconds
            </Text>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => {
                setIsGeneratingVeniceAI(false);
                setVeniceGenerationProgress('');
                Alert.alert(
                  'Generation Cancelled',
                  'You can still view nearby restaurants or try again later.'
                );
              }}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <ScrollView
          style={styles.scrollView}
          onScrollBeginDrag={() => Keyboard.dismiss()}
          keyboardShouldPersistTaps="handled"
        >
        <View style={styles.header}>
          <Text style={styles.title}>📅 Daily Itinerary</Text>
          <Text style={styles.subtitle}>
            Enter your plans for the day and we'll recommend restaurants along your route
          </Text>
        </View>

        {/* Date selector */}
        <View style={styles.section}>
          <Text style={styles.label}>Date</Text>

          {/* Quick date selection buttons */}
          <View style={styles.dateButtonsRow}>
            <TouchableOpacity
              style={[
                styles.dateButton,
                date === new Date().toISOString().split('T')[0] && styles.dateButtonActive
              ]}
              onPress={() => setDate(new Date().toISOString().split('T')[0])}
              activeOpacity={0.7}
            >
              <Text style={[
                styles.dateButtonText,
                date === new Date().toISOString().split('T')[0] && styles.dateButtonTextActive
              ]}>
                Today
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.dateButton,
                date === new Date(Date.now() + 86400000).toISOString().split('T')[0] && styles.dateButtonActive
              ]}
              onPress={() => setDate(new Date(Date.now() + 86400000).toISOString().split('T')[0])}
              activeOpacity={0.7}
            >
              <Text style={[
                styles.dateButtonText,
                date === new Date(Date.now() + 86400000).toISOString().split('T')[0] && styles.dateButtonTextActive
              ]}>
                Tomorrow
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.dateButton,
                date === new Date(Date.now() + 172800000).toISOString().split('T')[0] && styles.dateButtonActive
              ]}
              onPress={() => setDate(new Date(Date.now() + 172800000).toISOString().split('T')[0])}
              activeOpacity={0.7}
            >
              <Text style={[
                styles.dateButtonText,
                date === new Date(Date.now() + 172800000).toISOString().split('T')[0] && styles.dateButtonTextActive
              ]}>
                Day After
              </Text>
            </TouchableOpacity>
          </View>

          {/* Calendar picker button */}
          <TouchableOpacity
            style={styles.calendarButton}
            onPress={() => setShowCalendar(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.calendarButtonText}>
              📅 {(() => {
                // Parse date without timezone conversion
                const [year, month, day] = date.split('-').map(Number);
                const localDate = new Date(year, month - 1, day);
                return localDate.toLocaleDateString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
                });
              })()}
            </Text>
            <Text style={styles.calendarButtonIcon}>▼</Text>
          </TouchableOpacity>

          {/* Custom date input (hidden, kept for compatibility) */}
          <TextInput
            style={[styles.dateInput, { display: 'none' }]}
            value={date}
            onChangeText={setDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#999"
          />
          <Text style={styles.hint}>Or enter a custom date (format: 2025-04-15)</Text>
        </View>

        {/* Itinerary input */}
        <View style={styles.section}>
          <Text style={styles.label}>Your Itinerary</Text>
          <TextInput
            style={styles.textInput}
            value={itineraryText}
            onChangeText={setItineraryText}
            multiline={true}
            numberOfLines={10}
            placeholder={getPlaceholderText()}
            placeholderTextColor="#999"
            textAlignVertical="top"
          />
          <Text style={styles.hint}>
            💡 Tip: Use any format - AI will understand it! Include times and durations for best results.
          </Text>

          {/* Start time input */}
          <View style={styles.timeInputContainer}>
            <Text style={styles.timeInputLabel}>⏰ Start Time:</Text>
            <TextInput
              style={styles.timeInput}
              value={startTime}
              onChangeText={setStartTime}
              placeholder="09:00"
              placeholderTextColor="#999"
              keyboardType="numbers-and-punctuation"
            />
            <Text style={styles.timeInputHint}>
              When do you start your day? (Format: HH:MM, e.g., 09:00)
            </Text>
          </View>

          {/* Parse button */}
          <TouchableOpacity
            style={[styles.parseButton, isParsing && styles.parseButtonDisabled]}
            onPress={handleParse}
            disabled={isParsing || !itineraryText.trim() || itineraryText === getPlaceholderText()}
            activeOpacity={0.7}
          >
            {isParsing ? (
              <>
                <ActivityIndicator size="small" color="#fff" style={{ marginRight: 8 }} />
                <Text style={styles.parseButtonText}>Parsing...</Text>
              </>
            ) : (
              <>
                <Text style={styles.parseButtonText}>🤖 Parse with AI</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Parsing indicator */}
        {isParsing && (
          <View style={styles.parsingBox}>
            <ActivityIndicator size="small" color="#007AFF" />
            <Text style={styles.parsingText}>Parsing your itinerary...</Text>
          </View>
        )}

        {/* Token warning */}
        {tokenWarning && (
          <View style={styles.warningBox}>
            <Text style={styles.warningText}>{tokenWarning}</Text>
          </View>
        )}

        {/* Token stats */}
        {tokenStats && (
          <View style={styles.statsBox}>
            <Text style={styles.statsTitle}>📊 Token Usage</Text>
            <Text style={styles.statsText}>
              {tokenStats.used.toLocaleString()} / {tokenStats.limit.toLocaleString()} tokens ({tokenStats.percentage}%)
            </Text>
            <Text style={styles.statsText}>Cost estimate: {tokenStats.costEstimate}</Text>
          </View>
        )}

        {/* Hotel location preview */}
        {hotelLocation && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>🏨 Hotel Location</Text>
            <View style={styles.hotelCard}>
              <Text style={styles.hotelName}>{hotelLocation.name}</Text>
              <Text style={styles.hotelSource}>
                {hotelLocation.source === 'user_provided'
                  ? '✓ Extracted from your itinerary'
                  : 'ℹ️ Inferred from first attraction'}
              </Text>
              {!hotelLocation.coordinates && (
                <Text style={styles.warningText}>⚠️ Location not found</Text>
              )}
            </View>
          </View>
        )}

        {/* Parsed attractions preview */}
        {parsedAttractions.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Parsed Attractions ({parsedAttractions.length})</Text>

            {parsedAttractions.map((attr, idx) => (
              <React.Fragment key={attr.id}>
                {/* Attraction Card */}
                <View
                  style={[
                    styles.attractionCard,
                    attr.isPlaceholder && styles.placeholderCard
                  ]}
                >
                  <View style={styles.attractionHeader}>
                    <Text style={styles.attractionName}>
                      {idx + 1}. {attr.isPlaceholder ? `🍽️ ${attr.name}` : attr.name}
                    </Text>
                    {attr.coordinates && (
                      <Text style={styles.coordsBadge}>📍</Text>
                    )}
                  </View>

                  {!attr.isPlaceholder && (
                    <View style={styles.attractionDetails}>
                      {attr.estimatedTime && (
                        <Text style={styles.detailText}>
                          ⏰ Arrive: {attr.estimatedTime}
                        </Text>
                      )}
                      {attr.estimatedDuration > 0 && (
                        <Text style={styles.detailText}>
                          ⌚ Duration: {Math.floor(attr.estimatedDuration / 60)}h {attr.estimatedDuration % 60}m
                        </Text>
                      )}
                    </View>
                  )}

                  {attr.isPlaceholder && (
                    <View style={styles.attractionDetails}>
                      {attr.estimatedTime ? (
                        <Text style={styles.detailText}>
                          {'\u23F0'} {attr.estimatedTime} {'\u00B7'} ~{attr.estimatedDuration} min
                        </Text>
                      ) : (
                        <Text style={styles.placeholderText}>Suggested meal break</Text>
                      )}
                    </View>
                  )}

                  {!attr.coordinates && !attr.isPlaceholder && (
                    <Text style={styles.warningText}>⚠️ Location not found</Text>
                  )}
                </View>

                {/* Travel Time Indicator (between attractions) */}
                {idx < parsedAttractions.length - 1 &&
                 attr.coordinates &&
                 parsedAttractions[idx + 1].coordinates && (() => {
                  const dist = calculateDistance(attr.coordinates!, parsedAttractions[idx + 1].coordinates!);
                  const walkMin = Math.ceil(dist / 83); // 83m/min ≈ 5km/h
                  const useTransit = walkMin > 15;
                  const transitMin = useTransit ? Math.ceil(20 + (dist / 1000) * 5) : 0;
                  const travelMin = useTransit ? transitMin : walkMin;
                  const distLabel = dist < 1000 ? `${Math.round(dist)}m` : `${(dist / 1000).toFixed(1)}km`;
                  return (
                    <View style={styles.travelIndicator}>
                      <Text style={styles.travelText}>
                        {useTransit ? '🚇' : '🚶'} {distLabel} · ~{travelMin} min {useTransit ? 'transit' : 'walk'}
                      </Text>
                    </View>
                  );
                })()}
              </React.Fragment>
            ))}
          </View>
        )}

        {/* Action buttons */}
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[styles.button, styles.secondaryButton]}
            onPress={handleClear}
            disabled={isSaving || isParsing}
          >
            <Text style={styles.secondaryButtonText}>Clear</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.primaryButton]}
            onPress={handleSave}
            disabled={isSaving || isParsing || parsedAttractions.length === 0}
          >
            {isSaving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Save & Continue</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Help section */}
        <View style={styles.helpBox}>
          <Text style={styles.helpTitle}>ℹ️ How It Works</Text>
          <Text style={styles.helpText}>
            1. Enter your daily plans in any format{'\n'}
            2. AI parses and structures your itinerary{'\n'}
            3. We find coordinates for each attraction{'\n'}
            4. Generate a route path for restaurant recommendations{'\n'}
            5. View curated restaurants along your route!
          </Text>
        </View>
      </ScrollView>
      </KeyboardAvoidingView>

      {/* Calendar Modal */}
      <Modal
        visible={showCalendar}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowCalendar(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.calendarModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Date</Text>
              <TouchableOpacity onPress={() => setShowCalendar(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <Calendar
              current={date}
              onDayPress={(day) => {
                setDate(day.dateString);
                setShowCalendar(false);
              }}
              markedDates={{
                [date]: { selected: true, selectedColor: '#007AFF' }
              }}
              theme={{
                todayTextColor: '#007AFF',
                selectedDayBackgroundColor: '#007AFF',
                selectedDayTextColor: '#ffffff',
                arrowColor: '#007AFF',
                monthTextColor: '#333',
                textDayFontSize: 16,
                textMonthFontSize: 18,
                textDayHeaderFontSize: 14,
              }}
            />

            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowCalendar(false)}
            >
              <Text style={styles.modalCloseButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5'
  },
  scrollView: {
    flex: 1,
    padding: 16
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666'
  },
  header: {
    marginBottom: 24
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    lineHeight: 22
  },
  section: {
    marginBottom: 20
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#555',
    marginBottom: 8
  },
  dateButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 15,
  },
  dateButton: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  dateButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  dateButtonText: {
    fontSize: 15,
    fontWeight: '600' as any,
    color: '#333',
  },
  dateButtonTextActive: {
    color: '#fff',
  },
  dateInput: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#ddd'
  },
  textInput: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#ddd',
    minHeight: 200,
    textAlignVertical: 'top'
  },
  hint: {
    fontSize: 13,
    color: '#999',
    marginTop: 6,
    fontStyle: 'italic'
  },
  timeInputContainer: {
    marginTop: 16,
    marginBottom: 16,
    padding: 12,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  timeInputLabel: {
    fontSize: 15,
    fontWeight: '600' as any,
    color: '#333',
    marginBottom: 8,
  },
  timeInput: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#ddd',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  timeInputHint: {
    fontSize: 12,
    color: '#666',
    marginTop: 6,
    fontStyle: 'italic',
  },
  parsingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16
  },
  parsingText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#1976D2'
  },
  warningBox: {
    backgroundColor: '#FFF3CD',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FFC107'
  },
  warningText: {
    fontSize: 13,
    color: '#856404'
  },
  statsBox: {
    backgroundColor: '#E8F5E9',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16
  },
  statsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2E7D32',
    marginBottom: 6
  },
  statsText: {
    fontSize: 13,
    color: '#2E7D32',
    marginBottom: 2
  },
  attractionCard: {
    backgroundColor: '#fff',
    padding: 14,
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e0e0e0'
  },
  placeholderCard: {
    backgroundColor: '#f9f9f9',
    borderStyle: 'dashed'
  },
  attractionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8
  },
  attractionName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    flex: 1
  },
  coordsBadge: {
    fontSize: 18
  },
  attractionDetails: {
    flexDirection: 'row',
    gap: 16
  },
  detailText: {
    fontSize: 14,
    color: '#666'
  },
  placeholderText: {
    fontSize: 13,
    color: '#999',
    fontStyle: 'italic'
  },
  travelIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    marginVertical: 4,
  },
  travelText: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
    marginBottom: 20
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center'
  },
  primaryButton: {
    backgroundColor: '#34C759'
  },
  secondaryButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd'
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600'
  },
  secondaryButtonText: {
    color: '#555',
    fontSize: 16,
    fontWeight: '600'
  },
  helpBox: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e0e0e0'
  },
  helpTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8
  },
  helpText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 22
  },

  // Venice AI generation modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  progressModal: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '90%',
    maxWidth: 400,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center'
  },
  modalSpinner: {
    marginVertical: 16
  },
  progressText: {
    fontSize: 16,
    color: '#007AFF',
    marginTop: 12,
    marginBottom: 8,
    textAlign: 'center'
  },
  costText: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    fontWeight: '600'
  },
  estimateText: {
    fontSize: 13,
    color: '#999',
    marginTop: 8,
    marginBottom: 20,
    textAlign: 'center'
  },
  cancelButton: {
    backgroundColor: '#FF3B30',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginTop: 8
  },
  cancelButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600'
  },

  // Calendar date picker styles
  calendarButton: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: '#ddd',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  calendarButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  calendarButtonIcon: {
    fontSize: 12,
    color: '#666',
  },

  // Parse button styles
  parseButton: {
    backgroundColor: '#007AFF',
    borderRadius: 10,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  parseButtonDisabled: {
    backgroundColor: '#ccc',
    shadowOpacity: 0,
    elevation: 0,
  },
  parseButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },

  calendarModal: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    width: '90%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalClose: {
    fontSize: 24,
    color: '#666',
    padding: 4,
  },
  modalCloseButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    marginTop: 20,
  },
  modalCloseButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  hotelCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#4CAF50',
  },
  hotelName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  hotelSource: {
    color: '#b0b0b0',
    fontSize: 12,
    fontStyle: 'italic',
  },
});
