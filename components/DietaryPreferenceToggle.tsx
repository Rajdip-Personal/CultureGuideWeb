/**
 * DietaryPreferenceToggle Component
 *
 * Reusable toggle component for dietary preference settings.
 * Uses React Native Switch for native look and feel.
 */

import { View, Text, Switch, StyleSheet } from 'react-native';

interface DietaryPreferenceToggleProps {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}

export default function DietaryPreferenceToggle({
  label,
  description,
  value,
  onValueChange,
}: DietaryPreferenceToggleProps) {
  return (
    <View style={styles.container}>
      <View style={styles.textContainer}>
        <Text style={styles.label}>{label}</Text>
        {description && <Text style={styles.description}>{description}</Text>}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: '#e0e0e0', true: '#a7d4ff' }}
        thumbColor={value ? '#007AFF' : '#f4f3f4'}
        ios_backgroundColor="#e0e0e0"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  textContainer: {
    flex: 1,
    marginRight: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '600' as any,
    color: '#333',
    marginBottom: 4,
  },
  description: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
  },
});
