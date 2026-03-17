/**
 * Meal Time Resolver
 *
 * Determines which meal is currently relevant based on time of day.
 * Uses European meal time windows appropriate for Paris/Venice/Rome.
 */

export type ActiveMeal = 'breakfast' | 'lunch' | 'dinner' | 'none';

export interface MealTimeWindow {
  meal: ActiveMeal;
  windowStart: string;   // "HH:MM" 24hr
  windowEnd: string;     // "HH:MM" 24hr
  urgency: 'upcoming' | 'active' | 'closing_soon' | 'closed';
}

/**
 * Meal time windows (European style, appropriate for Paris/Venice/Rome):
 * - Breakfast: 07:00 - 10:30
 * - Lunch:     12:00 - 14:30  (European lunch ends sharply at 14:30)
 * - Dinner:    19:00 - 22:00
 * - None:      between windows
 */
const MEAL_WINDOWS = {
  breakfast: { start: 7 * 60, end: 10 * 60 + 30 },      // 07:00 - 10:30
  lunch: { start: 12 * 60, end: 14 * 60 + 30 },         // 12:00 - 14:30
  dinner: { start: 19 * 60, end: 22 * 60 }              // 19:00 - 22:00
};

/**
 * Convert time to minutes since midnight
 */
function timeToMinutes(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

/**
 * Convert minutes since midnight to "HH:MM" format
 */
function minutesToTimeString(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
}

/**
 * Calculate urgency for a meal window
 */
function calculateUrgency(currentMinutes: number, windowStart: number, windowEnd: number): 'upcoming' | 'active' | 'closing_soon' | 'closed' {
  const UPCOMING_THRESHOLD = 60;      // 60 minutes before window opens
  const CLOSING_SOON_THRESHOLD = 30;  // 30 minutes before window closes

  // Closed (past window)
  if (currentMinutes > windowEnd) {
    return 'closed';
  }

  // Upcoming (within 60 minutes of opening)
  if (currentMinutes < windowStart && currentMinutes >= windowStart - UPCOMING_THRESHOLD) {
    return 'upcoming';
  }

  // Active (currently in window)
  if (currentMinutes >= windowStart && currentMinutes <= windowEnd) {
    // Closing soon (less than 30 minutes left)
    if (currentMinutes > windowEnd - CLOSING_SOON_THRESHOLD) {
      return 'closing_soon';
    }
    return 'active';
  }

  // Between windows (not relevant yet)
  return 'closed';
}

/**
 * Derive which meal is currently relevant based on time of day
 */
export function resolveActiveMeal(currentTime: Date): MealTimeWindow {
  const currentMinutes = timeToMinutes(currentTime);

  console.log(`[MealTimeResolver] Current time: ${currentTime.toLocaleTimeString('en-US', { hour12: false })} (${currentMinutes} minutes)`);

  // Check breakfast
  const breakfastUrgency = calculateUrgency(currentMinutes, MEAL_WINDOWS.breakfast.start, MEAL_WINDOWS.breakfast.end);
  if (breakfastUrgency !== 'closed' || currentMinutes < MEAL_WINDOWS.breakfast.end) {
    if (breakfastUrgency !== 'closed') {
      return {
        meal: 'breakfast',
        windowStart: minutesToTimeString(MEAL_WINDOWS.breakfast.start),
        windowEnd: minutesToTimeString(MEAL_WINDOWS.breakfast.end),
        urgency: breakfastUrgency
      };
    }
  }

  // Check lunch
  const lunchUrgency = calculateUrgency(currentMinutes, MEAL_WINDOWS.lunch.start, MEAL_WINDOWS.lunch.end);
  if (lunchUrgency !== 'closed' || (currentMinutes >= MEAL_WINDOWS.breakfast.end && currentMinutes < MEAL_WINDOWS.lunch.end)) {
    if (lunchUrgency !== 'closed') {
      return {
        meal: 'lunch',
        windowStart: minutesToTimeString(MEAL_WINDOWS.lunch.start),
        windowEnd: minutesToTimeString(MEAL_WINDOWS.lunch.end),
        urgency: lunchUrgency
      };
    }
  }

  // Check dinner
  const dinnerUrgency = calculateUrgency(currentMinutes, MEAL_WINDOWS.dinner.start, MEAL_WINDOWS.dinner.end);
  if (dinnerUrgency !== 'closed' || (currentMinutes >= MEAL_WINDOWS.lunch.end && currentMinutes < MEAL_WINDOWS.dinner.end)) {
    if (dinnerUrgency !== 'closed') {
      return {
        meal: 'dinner',
        windowStart: minutesToTimeString(MEAL_WINDOWS.dinner.start),
        windowEnd: minutesToTimeString(MEAL_WINDOWS.dinner.end),
        urgency: dinnerUrgency
      };
    }
  }

  // Between windows or after dinner
  // Determine which meal to default to based on time of day
  if (currentMinutes < MEAL_WINDOWS.breakfast.start) {
    // Before breakfast window (early morning)
    return {
      meal: 'breakfast',
      windowStart: minutesToTimeString(MEAL_WINDOWS.breakfast.start),
      windowEnd: minutesToTimeString(MEAL_WINDOWS.breakfast.end),
      urgency: 'closed'
    };
  } else if (currentMinutes > MEAL_WINDOWS.breakfast.end && currentMinutes < MEAL_WINDOWS.lunch.start) {
    // Between breakfast and lunch
    return {
      meal: 'lunch',
      windowStart: minutesToTimeString(MEAL_WINDOWS.lunch.start),
      windowEnd: minutesToTimeString(MEAL_WINDOWS.lunch.end),
      urgency: 'upcoming'
    };
  } else if (currentMinutes > MEAL_WINDOWS.lunch.end && currentMinutes < MEAL_WINDOWS.dinner.start) {
    // Between lunch and dinner
    return {
      meal: 'dinner',
      windowStart: minutesToTimeString(MEAL_WINDOWS.dinner.start),
      windowEnd: minutesToTimeString(MEAL_WINDOWS.dinner.end),
      urgency: 'upcoming'
    };
  } else {
    // After dinner (late evening)
    return {
      meal: 'none',
      windowStart: '',
      windowEnd: '',
      urgency: 'closed'
    };
  }
}

/**
 * Get comprehensive meal time context including next meal
 */
export function getMealTimeContext(currentTime: Date): {
  activeMeal: MealTimeWindow;
  nextMeal: MealTimeWindow;
  minutesUntilNext: number;
} {
  const currentMinutes = timeToMinutes(currentTime);
  const activeMeal = resolveActiveMeal(currentTime);

  // Determine next meal
  let nextMeal: MealTimeWindow;
  let minutesUntilNext: number;

  if (currentMinutes < MEAL_WINDOWS.breakfast.start) {
    // Next is breakfast
    nextMeal = {
      meal: 'breakfast',
      windowStart: minutesToTimeString(MEAL_WINDOWS.breakfast.start),
      windowEnd: minutesToTimeString(MEAL_WINDOWS.breakfast.end),
      urgency: 'upcoming'
    };
    minutesUntilNext = MEAL_WINDOWS.breakfast.start - currentMinutes;
  } else if (currentMinutes < MEAL_WINDOWS.lunch.start) {
    // Next is lunch
    nextMeal = {
      meal: 'lunch',
      windowStart: minutesToTimeString(MEAL_WINDOWS.lunch.start),
      windowEnd: minutesToTimeString(MEAL_WINDOWS.lunch.end),
      urgency: 'upcoming'
    };
    minutesUntilNext = MEAL_WINDOWS.lunch.start - currentMinutes;
  } else if (currentMinutes < MEAL_WINDOWS.dinner.start) {
    // Next is dinner
    nextMeal = {
      meal: 'dinner',
      windowStart: minutesToTimeString(MEAL_WINDOWS.dinner.start),
      windowEnd: minutesToTimeString(MEAL_WINDOWS.dinner.end),
      urgency: 'upcoming'
    };
    minutesUntilNext = MEAL_WINDOWS.dinner.start - currentMinutes;
  } else {
    // Next is tomorrow's breakfast
    nextMeal = {
      meal: 'breakfast',
      windowStart: minutesToTimeString(MEAL_WINDOWS.breakfast.start),
      windowEnd: minutesToTimeString(MEAL_WINDOWS.breakfast.end),
      urgency: 'upcoming'
    };
    minutesUntilNext = (24 * 60) - currentMinutes + MEAL_WINDOWS.breakfast.start;
  }

  console.log(`[MealTimeResolver] Active: ${activeMeal.meal} (${activeMeal.urgency}), Next: ${nextMeal.meal} in ${minutesUntilNext} minutes`);

  return {
    activeMeal,
    nextMeal,
    minutesUntilNext
  };
}

/**
 * Get human-readable warning message for closed meal windows
 */
export function getMealTimeWarning(meal: 'breakfast' | 'lunch' | 'dinner', urgency: string): string {
  if (urgency === 'closed') {
    const endTime = minutesToTimeString(MEAL_WINDOWS[meal].end);
    return `${meal.charAt(0).toUpperCase() + meal.slice(1)} service typically ends at ${endTime}`;
  } else if (urgency === 'closing_soon') {
    const endTime = minutesToTimeString(MEAL_WINDOWS[meal].end);
    return `⚠️ ${meal.charAt(0).toUpperCase() + meal.slice(1)} service closes soon at ${endTime}`;
  }
  return '';
}
