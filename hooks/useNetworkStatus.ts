import { useState, useEffect, useRef } from 'react';
import { Platform } from 'react-native';

/**
 * Hook that monitors network connectivity.
 * Returns { isConnected, isInternetReachable }.
 * Polls every 10 seconds when app is active.
 * On web, uses navigator.onLine + event listeners.
 */
export function useNetworkStatus() {
  const [isConnected, setIsConnected] = useState(true);
  const [isInternetReachable, setIsInternetReachable] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (Platform.OS === 'web') {
      const update = () => {
        setIsConnected(navigator.onLine);
        setIsInternetReachable(navigator.onLine);
      };
      update();
      window.addEventListener('online', update);
      window.addEventListener('offline', update);
      return () => {
        window.removeEventListener('online', update);
        window.removeEventListener('offline', update);
      };
    }

    // Native: use expo-network via dynamic import
    let mounted = true;
    async function checkNetwork() {
      try {
        const Network = await import('expo-network');
        const state = await Network.getNetworkStateAsync();
        if (mounted) {
          setIsConnected(state.isConnected ?? true);
          setIsInternetReachable(state.isInternetReachable ?? true);
        }
      } catch {
        // If the check itself fails, assume connected to avoid false positives
      }
    }

    checkNetwork();
    intervalRef.current = setInterval(checkNetwork, 10000);
    return () => {
      mounted = false;
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  return { isConnected, isInternetReachable };
}
