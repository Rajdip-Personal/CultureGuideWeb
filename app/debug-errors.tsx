/**
 * Error Viewer Screen
 *
 * Debug screen to view all logged errors and breadcrumbs.
 * Access via: /debug-errors route
 */

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
import { router } from 'expo-router';
import { errorLogger } from '../services/errorLogger';

export default function DebugErrorsScreen() {
  const [errors, setErrors] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    loadErrors();
  }, []);

  async function loadErrors() {
    try {
      setIsLoading(true);
      const [recentErrors, errorStats] = await Promise.all([
        errorLogger.getRecentErrors(20),
        errorLogger.getErrorStats(),
      ]);
      setErrors(recentErrors);
      setStats(errorStats);
    } catch (error) {
      console.error('[DebugErrors] Failed to load errors:', error);
      Alert.alert('Error', 'Failed to load error logs');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleRefresh() {
    setIsRefreshing(true);
    await loadErrors();
    setIsRefreshing(false);
  }

  async function handleClearErrors() {
    Alert.alert(
      'Clear All Errors?',
      'This will delete all stored error logs and breadcrumbs.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              await errorLogger.clearErrors();
              await loadErrors();
              Alert.alert('Success', 'All errors cleared');
            } catch (error) {
              Alert.alert('Error', 'Failed to clear errors');
            }
          },
        },
      ]
    );
  }

  async function handleExportErrors() {
    try {
      const json = await errorLogger.exportErrors();
      console.log('[DebugErrors] Exported errors:', json);
      Alert.alert(
        'Errors Exported',
        'Error logs have been printed to console. Check React Native Debugger.',
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to export errors');
    }
  }

  function formatTimestamp(timestamp: number): string {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  }

  function getSeverityColor(severity: string): string {
    switch (severity) {
      case 'fatal':
        return '#FF3B30';
      case 'error':
        return '#FF9500';
      case 'warning':
        return '#FFCC00';
      case 'info':
        return '#007AFF';
      default:
        return '#8E8E93';
    }
  }

  function renderStats() {
    if (!stats) return null;

    return (
      <View style={styles.statsContainer}>
        <Text style={styles.statsTitle}>Error Statistics</Text>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.totalErrors}</Text>
            <Text style={styles.statLabel}>Total Errors</Text>
          </View>

          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.recentErrorRate.toFixed(1)}</Text>
            <Text style={styles.statLabel}>Errors/Hour (24h)</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: '#FF3B30' }]}>
              {stats.errorsBySeverity.fatal + stats.errorsBySeverity.error}
            </Text>
            <Text style={styles.statLabel}>Fatal + Error</Text>
          </View>

          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: '#FFCC00' }]}>
              {stats.errorsBySeverity.warning}
            </Text>
            <Text style={styles.statLabel}>Warnings</Text>
          </View>
        </View>

        {stats.mostCommonErrors.length > 0 && (
          <View style={styles.commonErrorsContainer}>
            <Text style={styles.commonErrorsTitle}>Most Common Errors</Text>
            {stats.mostCommonErrors.map((error: any, index: number) => (
              <View key={index} style={styles.commonErrorItem}>
                <Text style={styles.commonErrorCount}>{error.count}×</Text>
                <Text style={styles.commonErrorMessage} numberOfLines={2}>
                  {error.message}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>
    );
  }

  function renderError(error: any, index: number) {
    return (
      <TouchableOpacity
        key={error.id}
        style={styles.errorCard}
        onPress={() => {
          Alert.alert(
            `Error Details`,
            JSON.stringify(error, null, 2),
            [
              {
                text: 'Copy to Console',
                onPress: () => console.log('[ErrorDetails]', error),
              },
              { text: 'Close' },
            ]
          );
        }}
      >
        <View style={styles.errorHeader}>
          <View
            style={[
              styles.severityBadge,
              { backgroundColor: getSeverityColor(error.severity) },
            ]}
          >
            <Text style={styles.severityText}>
              {error.severity.toUpperCase()}
            </Text>
          </View>
          <Text style={styles.errorTime}>{formatTimestamp(error.timestamp)}</Text>
        </View>

        <Text style={styles.errorMessage} numberOfLines={2}>
          {error.message}
        </Text>

        {error.context && (
          <View style={styles.contextContainer}>
            <Text style={styles.contextLabel}>Context:</Text>
            <Text style={styles.contextText} numberOfLines={3}>
              {JSON.stringify(error.context, null, 2)}
            </Text>
          </View>
        )}

        {error.breadcrumbs && error.breadcrumbs.length > 0 && (
          <View style={styles.breadcrumbsContainer}>
            <Text style={styles.breadcrumbsLabel}>
              📍 {error.breadcrumbs.length} breadcrumbs
            </Text>
          </View>
        )}

        {error.error?.stack && (
          <View style={styles.stackContainer}>
            <Text style={styles.stackLabel}>Stack trace available</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading error logs...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Error Logs</Text>
        <Text style={styles.subtitle}>Debug & Troubleshooting</Text>
      </View>

      <View style={styles.actionBar}>
        <TouchableOpacity style={styles.actionButton} onPress={handleRefresh}>
          <Text style={styles.actionButtonText}>🔄 Refresh</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} onPress={handleExportErrors}>
          <Text style={styles.actionButtonText}>📤 Export</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.dangerButton]}
          onPress={handleClearErrors}
        >
          <Text style={[styles.actionButtonText, styles.dangerButtonText]}>
            🗑️ Clear
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />
        }
      >
        {renderStats()}

        <View style={styles.errorsContainer}>
          <Text style={styles.sectionTitle}>Recent Errors ({errors.length})</Text>

          {errors.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateIcon}>✅</Text>
              <Text style={styles.emptyStateTitle}>No Errors Logged</Text>
              <Text style={styles.emptyStateMessage}>
                Your app is running smoothly! Errors will appear here when they occur.
              </Text>
            </View>
          ) : (
            errors.map((error, index) => renderError(error, index))
          )}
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
  header: {
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 4,
    color: '#333',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
  },
  actionBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  actionButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#007AFF',
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
  },
  dangerButton: {
    backgroundColor: '#FF3B30',
  },
  dangerButtonText: {
    color: '#fff',
  },
  scrollView: {
    flex: 1,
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
  statsContainer: {
    backgroundColor: '#fff',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
    color: '#333',
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 16,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#007AFF',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  commonErrorsContainer: {
    marginTop: 8,
  },
  commonErrorsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
  },
  commonErrorItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    gap: 8,
  },
  commonErrorCount: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FF3B30',
    minWidth: 40,
  },
  commonErrorMessage: {
    flex: 1,
    fontSize: 13,
    color: '#333',
  },
  errorsContainer: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
    color: '#333',
  },
  errorCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  errorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  severityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  severityText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.5,
  },
  errorTime: {
    fontSize: 12,
    color: '#999',
  },
  errorMessage: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  contextContainer: {
    backgroundColor: '#f8f9fa',
    padding: 8,
    borderRadius: 6,
    marginTop: 8,
  },
  contextLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#666',
    marginBottom: 4,
  },
  contextText: {
    fontSize: 11,
    color: '#333',
    fontFamily: 'Courier',
  },
  breadcrumbsContainer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  breadcrumbsLabel: {
    fontSize: 11,
    color: '#007AFF',
    fontWeight: '600',
  },
  stackContainer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  stackLabel: {
    fontSize: 11,
    color: '#FF9500',
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
  },
  emptyStateIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
  },
  emptyStateMessage: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
});
