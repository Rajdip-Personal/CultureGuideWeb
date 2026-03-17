/**
 * Network Service — Non-hook network status check for use in services.
 *
 * Unlike useNetworkStatus (React hook), this can be called from any
 * service or utility function outside of React component context.
 * On web, uses navigator.onLine.
 */

import { Platform } from 'react-native';

/**
 * Check if the device has network connectivity.
 * Returns { isConnected, isInternetReachable }.
 * Falls back to { true, true } on error to avoid false offline states.
 */
export async function checkNetworkStatus(): Promise<{
  isConnected: boolean;
  isInternetReachable: boolean;
}> {
  try {
    if (Platform.OS === 'web') {
      return {
        isConnected: navigator.onLine,
        isInternetReachable: navigator.onLine,
      };
    }
    const Network = await import('expo-network');
    const state = await Network.getNetworkStateAsync();
    return {
      isConnected: state.isConnected ?? true,
      isInternetReachable: state.isInternetReachable ?? true,
    };
  } catch {
    return { isConnected: true, isInternetReachable: true };
  }
}
