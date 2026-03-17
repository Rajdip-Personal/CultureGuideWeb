import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { storageService } from '../services/storageService';
import { useNetworkStatus } from '../hooks/useNetworkStatus';

export default function RootLayout() {
  const { isConnected, isInternetReachable } = useNetworkStatus();
  const isOffline = !isConnected || !isInternetReachable;

  // Background cache cleanup on app startup
  useEffect(() => {
    console.log('[App] Background cache cleanup started');
    storageService.clearExpiredCache().catch(err =>
      console.warn('[App] Cache cleanup failed silently:', err)
    );
  }, []);

  return (
    <>
      <StatusBar style="auto" />
      {isOffline && (
        <View style={offlineStyles.banner}>
          <Text style={offlineStyles.text}>You're offline — cached data and local features still work</Text>
        </View>
      )}
      <Stack>
        <Stack.Screen
          name="index"
          options={{
            title: 'Culture Guide',
            headerShown: true,
          }}
        />
        <Stack.Screen
          name="cities"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="exhibits"
          options={{
            headerShown: false,
          }}
        />
      </Stack>
    </>
  );
}

const offlineStyles = StyleSheet.create({
  banner: {
    backgroundColor: '#FF3B30',
    paddingVertical: 6,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  text: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
});
