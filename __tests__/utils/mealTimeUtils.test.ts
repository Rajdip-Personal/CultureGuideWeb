import { MEAL_TIMES, getMealTimeLabel, getMealEmoji, getFullMealLabel } from '../../utils/mealTimeUtils';

describe('mealTimeUtils', () => {
  test('MEAL_TIMES has correct values', () => {
    expect(MEAL_TIMES.breakfast).toBe('8:00 AM');
    expect(MEAL_TIMES.lunch).toBe('12:00 PM');
    expect(MEAL_TIMES.dinner).toBe('7:00 PM');
    expect(MEAL_TIMES.snack).toBe('3:00 PM');
  });

  test('getMealTimeLabel returns correct time for each meal', () => {
    expect(getMealTimeLabel('breakfast')).toBe('8:00 AM');
    expect(getMealTimeLabel('lunch')).toBe('12:00 PM');
    expect(getMealTimeLabel('dinner')).toBe('7:00 PM');
    expect(getMealTimeLabel('snack')).toBe('3:00 PM');
  });

  test('getMealEmoji returns correct emoji for each meal', () => {
    expect(getMealEmoji('breakfast')).toBe('☀️');
    expect(getMealEmoji('lunch')).toBe('🍽️');
    expect(getMealEmoji('dinner')).toBe('🌙');
    expect(getMealEmoji('snack')).toBe('☕');
  });

  test('getFullMealLabel returns formatted label with emoji and time', () => {
    expect(getFullMealLabel('breakfast')).toBe('☀️ Breakfast (8:00 AM)');
    expect(getFullMealLabel('lunch')).toBe('🍽️ Lunch (12:00 PM)');
    expect(getFullMealLabel('dinner')).toBe('🌙 Dinner (7:00 PM)');
    expect(getFullMealLabel('snack')).toBe('☕ Snack (3:00 PM)');
  });
});
