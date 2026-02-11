/**
 * Central meal time definitions and utilities
 */

export const MEAL_TIMES = {
  breakfast: '8:00 AM',
  lunch: '12:00 PM',
  dinner: '7:00 PM',
  snack: '3:00 PM'
} as const;

export type MealType = keyof typeof MEAL_TIMES;

/**
 * Get display label for meal type
 * Used by RestaurantRecommendationCard
 */
export function getMealTimeLabel(mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack'): string {
  return MEAL_TIMES[mealType];
}

/**
 * Get emoji for meal type
 */
export function getMealEmoji(mealType: MealType): string {
  const emojis = {
    breakfast: '☀️',
    lunch: '🍽️',
    dinner: '🌙',
    snack: '☕'
  };
  return emojis[mealType];
}

/**
 * Get full meal label with emoji and time
 * Example: "☀️ Breakfast (8:00 AM)"
 */
export function getFullMealLabel(mealType: MealType): string {
  return `${getMealEmoji(mealType)} ${capitalizeFirst(mealType)} (${MEAL_TIMES[mealType]})`;
}

function capitalizeFirst(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
