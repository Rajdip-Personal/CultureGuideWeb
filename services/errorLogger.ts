/**
 * Centralized Error Logging Service
 *
 * Captures errors, tracks breadcrumbs, and stores them for later analysis.
 * Works standalone with AsyncStorage, but can integrate with Sentry when available.
 *
 * Features:
 * - Persistent error storage (last 50 errors)
 * - Breadcrumb tracking (user actions)
 * - Context enrichment (device info, app state)
 * - Cost tracking for AI operations
 * - Crash reporting
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

// Optional: Uncomment when Sentry is installed
// import * as Sentry from '@sentry/react-native';

const STORAGE_KEY = '@culture_guide:error_logs';
const BREADCRUMB_KEY = '@culture_guide:breadcrumbs';
const MAX_STORED_ERRORS = 50;
const MAX_BREADCRUMBS = 100;

type ErrorSeverity = 'fatal' | 'error' | 'warning' | 'info' | 'debug';

interface ErrorLog {
  id: string;
  timestamp: number;
  severity: ErrorSeverity;
  message: string;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
  context?: Record<string, any>;
  breadcrumbs: Breadcrumb[];
  deviceInfo: DeviceInfo;
}

interface Breadcrumb {
  timestamp: number;
  category: string;
  message: string;
  data?: Record<string, any>;
  level: 'info' | 'warning' | 'error';
}

interface DeviceInfo {
  platform: string;
  osVersion: string;
  appVersion: string;
  deviceModel?: string;
}

class ErrorLoggerService {
  private breadcrumbs: Breadcrumb[] = [];
  private isInitialized = false;
  private sentryEnabled = false;

  constructor() {
    this.initialize();
  }

  private async initialize() {
    try {
      // Load persisted breadcrumbs
      const stored = await AsyncStorage.getItem(BREADCRUMB_KEY);
      if (stored) {
        this.breadcrumbs = JSON.parse(stored);
      }

      // Check if Sentry is available
      // Uncomment when Sentry is installed:
      // this.sentryEnabled = typeof Sentry !== 'undefined';

      this.isInitialized = true;
      console.log('[ErrorLogger] Initialized (Sentry:', this.sentryEnabled ? 'enabled' : 'disabled', ')');
    } catch (error) {
      console.error('[ErrorLogger] Failed to initialize:', error);
    }
  }

  private getDeviceInfo(): DeviceInfo {
    return {
      platform: Platform.OS,
      osVersion: Platform.Version.toString(),
      appVersion: Constants.expoConfig?.version || '1.0.0',
      deviceModel: Constants.deviceName,
    };
  }

  /**
   * Add a breadcrumb (user action for debugging)
   */
  addBreadcrumb(category: string, message: string, data?: Record<string, any>, level: 'info' | 'warning' | 'error' = 'info') {
    const breadcrumb: Breadcrumb = {
      timestamp: Date.now(),
      category,
      message,
      data,
      level,
    };

    this.breadcrumbs.push(breadcrumb);

    // Keep only last 100 breadcrumbs
    if (this.breadcrumbs.length > MAX_BREADCRUMBS) {
      this.breadcrumbs = this.breadcrumbs.slice(-MAX_BREADCRUMBS);
    }

    // Persist breadcrumbs
    AsyncStorage.setItem(BREADCRUMB_KEY, JSON.stringify(this.breadcrumbs)).catch(err =>
      console.warn('[ErrorLogger] Failed to persist breadcrumb:', err)
    );

    // Send to Sentry if available
    if (this.sentryEnabled) {
      // Uncomment when Sentry is installed:
      // Sentry.addBreadcrumb({ category, message, data, level });
    }

    console.log(`[Breadcrumb:${category}] ${message}`, data || '');
  }

  /**
   * Log an error with context
   */
  async captureError(
    error: Error | string,
    context?: Record<string, any>,
    severity: ErrorSeverity = 'error'
  ) {
    try {
      const errorLog: ErrorLog = {
        id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        timestamp: Date.now(),
        severity,
        message: typeof error === 'string' ? error : error.message,
        error: typeof error !== 'string' ? {
          name: error.name,
          message: error.message,
          stack: error.stack,
        } : undefined,
        context,
        breadcrumbs: [...this.breadcrumbs], // Snapshot of breadcrumbs at error time
        deviceInfo: this.getDeviceInfo(),
      };

      // Store error locally
      await this.storeError(errorLog);

      // Log to console
      console.error(`[Error:${severity}] ${errorLog.message}`, {
        context,
        error: typeof error !== 'string' ? error : undefined,
      });

      // Send to Sentry if available
      if (this.sentryEnabled) {
        // Uncomment when Sentry is installed:
        // if (typeof error !== 'string') {
        //   Sentry.captureException(error, {
        //     level: severity === 'fatal' ? 'fatal' : severity,
        //     extra: context,
        //   });
        // } else {
        //   Sentry.captureMessage(error, {
        //     level: severity === 'fatal' ? 'fatal' : severity,
        //     extra: context,
        //   });
        // }
      }

      return errorLog.id;
    } catch (err) {
      console.error('[ErrorLogger] Failed to capture error:', err);
      return null;
    }
  }

  /**
   * Track AI cost events
   */
  trackAICost(cost: number, reason: string, details?: Record<string, any>) {
    this.addBreadcrumb('ai_cost', `Spent $${cost.toFixed(4)}: ${reason}`, {
      cost,
      reason,
      ...details,
    }, 'info');
  }

  /**
   * Track performance metrics
   */
  trackPerformance(operation: string, durationMs: number, success: boolean, details?: Record<string, any>) {
    this.addBreadcrumb('performance', `${operation}: ${durationMs}ms (${success ? 'success' : 'failed'})`, {
      operation,
      durationMs,
      success,
      ...details,
    }, success ? 'info' : 'warning');
  }

  /**
   * Track user actions
   */
  trackAction(action: string, details?: Record<string, any>) {
    this.addBreadcrumb('user_action', action, details, 'info');
  }

  /**
   * Store error in AsyncStorage
   */
  private async storeError(errorLog: ErrorLog) {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      let errors: ErrorLog[] = stored ? JSON.parse(stored) : [];

      errors.push(errorLog);

      // Keep only last 50 errors
      if (errors.length > MAX_STORED_ERRORS) {
        errors = errors.slice(-MAX_STORED_ERRORS);
      }

      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(errors));
    } catch (err) {
      console.error('[ErrorLogger] Failed to store error:', err);
    }
  }

  /**
   * Get all stored errors for debugging
   */
  async getStoredErrors(): Promise<ErrorLog[]> {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (err) {
      console.error('[ErrorLogger] Failed to retrieve errors:', err);
      return [];
    }
  }

  /**
   * Get recent errors (last N)
   */
  async getRecentErrors(count: number = 10): Promise<ErrorLog[]> {
    const errors = await this.getStoredErrors();
    return errors.slice(-count).reverse();
  }

  /**
   * Clear all stored errors
   */
  async clearErrors() {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
      await AsyncStorage.removeItem(BREADCRUMB_KEY);
      this.breadcrumbs = [];
      console.log('[ErrorLogger] Cleared all errors and breadcrumbs');
    } catch (err) {
      console.error('[ErrorLogger] Failed to clear errors:', err);
    }
  }

  /**
   * Get error statistics
   */
  async getErrorStats(): Promise<{
    totalErrors: number;
    errorsBySeverity: Record<ErrorSeverity, number>;
    recentErrorRate: number; // errors per hour in last 24h
    mostCommonErrors: Array<{ message: string; count: number }>;
  }> {
    const errors = await this.getStoredErrors();
    const now = Date.now();
    const last24h = now - 24 * 60 * 60 * 1000;

    const errorsBySeverity: Record<ErrorSeverity, number> = {
      fatal: 0,
      error: 0,
      warning: 0,
      info: 0,
      debug: 0,
    };

    const errorCounts: Record<string, number> = {};
    let recentErrorCount = 0;

    errors.forEach(error => {
      errorsBySeverity[error.severity]++;
      errorCounts[error.message] = (errorCounts[error.message] || 0) + 1;

      if (error.timestamp > last24h) {
        recentErrorCount++;
      }
    });

    const mostCommonErrors = Object.entries(errorCounts)
      .map(([message, count]) => ({ message, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const recentErrorRate = recentErrorCount / 24; // per hour

    return {
      totalErrors: errors.length,
      errorsBySeverity,
      recentErrorRate,
      mostCommonErrors,
    };
  }

  /**
   * Export errors as JSON for debugging
   */
  async exportErrors(): Promise<string> {
    const errors = await this.getStoredErrors();
    return JSON.stringify(errors, null, 2);
  }
}

// Export singleton instance
export const errorLogger = new ErrorLoggerService();

// Export convenience functions
export const captureError = (error: Error | string, context?: Record<string, any>, severity?: ErrorSeverity) =>
  errorLogger.captureError(error, context, severity);

export const addBreadcrumb = (category: string, message: string, data?: Record<string, any>, level?: 'info' | 'warning' | 'error') =>
  errorLogger.addBreadcrumb(category, message, data, level);

export const trackAICost = (cost: number, reason: string, details?: Record<string, any>) =>
  errorLogger.trackAICost(cost, reason, details);

export const trackPerformance = (operation: string, durationMs: number, success: boolean, details?: Record<string, any>) =>
  errorLogger.trackPerformance(operation, durationMs, success, details);

export const trackAction = (action: string, details?: Record<string, any>) =>
  errorLogger.trackAction(action, details);
