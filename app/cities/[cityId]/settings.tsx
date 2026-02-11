/**
 * Settings Screen
 *
 * Allows users to configure dietary preferences.
 * All 8 dietary toggles + text input for other allergies.
 * Auto-saves on every change (no save button needed).
 */

import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
import { DietaryPreferences } from '../../../types';
import { storageService } from '../../../services/storageService';
import DietaryPreferenceToggle from '../../../components/DietaryPreferenceToggle';

export default function SettingsScreen() {
  const [preferences, setPreferences] = useState<DietaryPreferences>({
    vegetarian: false,
    vegan: false,
    glutenFree: false,
    dairyFree: false,
    nutAllergies: false,
    noBeef: false,
    halal: false,
    kosher: false,
    otherAllergies: '',
  });
  const [isLoading, setIsLoading] = useState(true);

  // Load preferences on mount
  useEffect(() => {
    loadPreferences();
  }, []);

  async function loadPreferences() {
    try {
      const prefs = await storageService.getDietaryPreferences();
      setPreferences(prefs);
    } catch (error) {
      console.error('Failed to load preferences:', error);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleToggleChange(key: keyof DietaryPreferences, value: boolean) {
    const updated = { ...preferences, [key]: value };
    setPreferences(updated);

    // Auto-save immediately
    try {
      await storageService.saveDietaryPreferences(updated);
      console.log(`Saved ${key}:`, value);
    } catch (error) {
      console.error('Failed to save preferences:', error);
      Alert.alert('Error', 'Failed to save preferences. Please try again.');
    }
  }

  async function handleTextChange(text: string) {
    const updated = { ...preferences, otherAllergies: text };
    setPreferences(updated);

    // Auto-save with slight delay for text input
    try {
      await storageService.saveDietaryPreferences(updated);
    } catch (error) {
      console.error('Failed to save preferences:', error);
    }
  }

  async function handleClearCache() {
    Alert.alert(
      'Clear Cache',
      'This will clear all cached restaurant data. You will need to reload restaurants.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              await storageService.clearCaches();
              Alert.alert('Success', 'Cache cleared successfully');
            } catch (error) {
              Alert.alert('Error', 'Failed to clear cache');
            }
          },
        },
      ]
    );
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading settings...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        <View style={styles.header}>
          <Text style={styles.title}>Settings</Text>
          <Text style={styles.subtitle}>
            Customize your dietary preferences
          </Text>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Dietary Preferences</Text>
            <Text style={styles.sectionSubtitle}>
              We'll use these to find safe dishes at restaurants
            </Text>
          </View>

          <View style={styles.toggleGroup}>
            <DietaryPreferenceToggle
              label="Vegetarian"
              description="No meat, poultry, or seafood"
              value={preferences.vegetarian}
              onValueChange={(value) => handleToggleChange('vegetarian', value)}
            />

            <DietaryPreferenceToggle
              label="Vegan"
              description="No animal products"
              value={preferences.vegan}
              onValueChange={(value) => handleToggleChange('vegan', value)}
            />

            <DietaryPreferenceToggle
              label="Gluten-Free"
              description="No wheat, barley, or rye"
              value={preferences.glutenFree}
              onValueChange={(value) => handleToggleChange('glutenFree', value)}
            />

            <DietaryPreferenceToggle
              label="Dairy-Free"
              description="No milk or dairy products"
              value={preferences.dairyFree}
              onValueChange={(value) => handleToggleChange('dairyFree', value)}
            />

            <DietaryPreferenceToggle
              label="Nut Allergies"
              description="No nuts or nut products"
              value={preferences.nutAllergies}
              onValueChange={(value) => handleToggleChange('nutAllergies', value)}
            />

            <DietaryPreferenceToggle
              label="No Beef"
              description="No beef or beef products"
              value={preferences.noBeef}
              onValueChange={(value) => handleToggleChange('noBeef', value)}
            />

            <DietaryPreferenceToggle
              label="Halal"
              description="Halal-certified only"
              value={preferences.halal}
              onValueChange={(value) => handleToggleChange('halal', value)}
            />

            <DietaryPreferenceToggle
              label="Kosher"
              description="Kosher-certified only"
              value={preferences.kosher}
              onValueChange={(value) => handleToggleChange('kosher', value)}
            />
          </View>

          <View style={styles.textInputContainer}>
            <Text style={styles.inputLabel}>Other Allergies</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g., shellfish, soy, eggs"
              value={preferences.otherAllergies}
              onChangeText={handleTextChange}
              multiline={true}
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Data Management</Text>
          </View>

          <TouchableOpacity
            style={styles.clearCacheButton}
            onPress={handleClearCache}
          >
            <Text style={styles.clearCacheText}>Clear Restaurant Cache</Text>
            <Text style={styles.clearCacheSubtext}>
              Removes all cached restaurant data
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            ℹ️ Your preferences are saved automatically and will be used to
            filter restaurants and show safe dish recommendations.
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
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
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    lineHeight: 22,
  },
  section: {
    marginTop: 20,
  },
  sectionHeader: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: '#f5f5f5',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700' as any,
    color: '#333',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
  },
  toggleGroup: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#e0e0e0',
  },
  textInputContainer: {
    backgroundColor: '#fff',
    padding: 16,
    borderTopWidth: 1,
    borderColor: '#f0f0f0',
    marginTop: 12,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600' as any,
    color: '#333',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    color: '#333',
    backgroundColor: '#fafafa',
    minHeight: 80,
  },
  clearCacheButton: {
    backgroundColor: '#fff',
    padding: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#e0e0e0',
  },
  clearCacheText: {
    fontSize: 16,
    fontWeight: '600' as any,
    color: '#d32f2f',
    marginBottom: 4,
  },
  clearCacheSubtext: {
    fontSize: 13,
    color: '#666',
  },
  infoBox: {
    backgroundColor: '#f0f8ff',
    padding: 16,
    margin: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#b3d9ff',
  },
  infoText: {
    fontSize: 13,
    color: '#333',
    lineHeight: 20,
  },
});
