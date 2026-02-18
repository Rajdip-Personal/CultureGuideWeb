import { useEffect } from 'react';
import { router } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';

export default function HomeScreen() {
  useEffect(() => {
    console.log('HomeScreen loaded - Redirecting to countries');

    // Small delay to ensure Root Layout is mounted
    const timer = setTimeout(() => {
      router.replace('/countries' as any);
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  // Show loading indicator while redirecting
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color="#007AFF" />
    </View>
  );
}
