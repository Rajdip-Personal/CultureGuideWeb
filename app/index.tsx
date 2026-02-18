import { useEffect } from 'react';
import { router } from 'expo-router';

export default function HomeScreen() {
  console.log('HomeScreen loaded - Redirecting to countries');

  useEffect(() => {
    // Redirect to countries screen
    router.replace('/countries' as any);
  }, []);

  return null;
}
