import { resolveActiveMeal, getMealTimeContext, getMealTimeWarning } from '../../utils/mealTimeResolver';

function makeDate(hours: number, minutes: number): Date {
  const d = new Date(2025, 3, 15); // April 15, 2025
  d.setHours(hours, minutes, 0, 0);
  return d;
}

describe('resolveActiveMeal', () => {
  test('early morning (5:00) returns breakfast with closed urgency', () => {
    const result = resolveActiveMeal(makeDate(5, 0));
    expect(result.meal).toBe('breakfast');
    expect(result.urgency).toBe('closed');
  });

  test('upcoming breakfast (6:15) returns breakfast upcoming', () => {
    const result = resolveActiveMeal(makeDate(6, 15));
    expect(result.meal).toBe('breakfast');
    expect(result.urgency).toBe('upcoming');
  });

  test('active breakfast (8:30) returns breakfast active', () => {
    const result = resolveActiveMeal(makeDate(8, 30));
    expect(result.meal).toBe('breakfast');
    expect(result.urgency).toBe('active');
  });

  test('closing soon breakfast (10:15) returns breakfast closing_soon', () => {
    const result = resolveActiveMeal(makeDate(10, 15));
    expect(result.meal).toBe('breakfast');
    expect(result.urgency).toBe('closing_soon');
  });

  test('between breakfast and lunch (11:00) returns lunch upcoming', () => {
    const result = resolveActiveMeal(makeDate(11, 0));
    expect(result.meal).toBe('lunch');
    expect(result.urgency).toBe('upcoming');
  });

  test('active lunch (12:30) returns lunch active', () => {
    const result = resolveActiveMeal(makeDate(12, 30));
    expect(result.meal).toBe('lunch');
    expect(result.urgency).toBe('active');
  });

  test('closing soon lunch (14:10) returns lunch closing_soon', () => {
    const result = resolveActiveMeal(makeDate(14, 10));
    expect(result.meal).toBe('lunch');
    expect(result.urgency).toBe('closing_soon');
  });

  test('between lunch and dinner (16:00) returns dinner upcoming', () => {
    const result = resolveActiveMeal(makeDate(16, 0));
    expect(result.meal).toBe('dinner');
    expect(result.urgency).toBe('upcoming');
  });

  test('active dinner (20:00) returns dinner active', () => {
    const result = resolveActiveMeal(makeDate(20, 0));
    expect(result.meal).toBe('dinner');
    expect(result.urgency).toBe('active');
  });

  test('closing soon dinner (21:45) returns dinner closing_soon', () => {
    const result = resolveActiveMeal(makeDate(21, 45));
    expect(result.meal).toBe('dinner');
    expect(result.urgency).toBe('closing_soon');
  });

  test('late evening (23:00) returns none', () => {
    const result = resolveActiveMeal(makeDate(23, 0));
    expect(result.meal).toBe('none');
    expect(result.urgency).toBe('closed');
  });

  test('window times are formatted as HH:MM', () => {
    const result = resolveActiveMeal(makeDate(8, 0));
    expect(result.windowStart).toBe('07:00');
    expect(result.windowEnd).toBe('10:30');
  });
});

describe('getMealTimeContext', () => {
  test('before breakfast returns breakfast as next meal', () => {
    const result = getMealTimeContext(makeDate(5, 0));
    expect(result.nextMeal.meal).toBe('breakfast');
    expect(result.minutesUntilNext).toBe(120); // 7:00 - 5:00 = 120min
  });

  test('during breakfast returns lunch as next meal', () => {
    const result = getMealTimeContext(makeDate(9, 0));
    expect(result.activeMeal.meal).toBe('breakfast');
    expect(result.nextMeal.meal).toBe('lunch');
    expect(result.minutesUntilNext).toBe(180); // 12:00 - 9:00 = 180min
  });

  test('during lunch returns dinner as next meal', () => {
    const result = getMealTimeContext(makeDate(13, 0));
    expect(result.activeMeal.meal).toBe('lunch');
    expect(result.nextMeal.meal).toBe('dinner');
    expect(result.minutesUntilNext).toBe(360); // 19:00 - 13:00 = 360min
  });

  test('after dinner returns tomorrow breakfast as next meal', () => {
    const result = getMealTimeContext(makeDate(23, 0));
    expect(result.nextMeal.meal).toBe('breakfast');
    // 24:00 - 23:00 + 7:00 = 480min
    expect(result.minutesUntilNext).toBe(480);
  });
});

describe('getMealTimeWarning', () => {
  test('closed urgency returns end time message', () => {
    const result = getMealTimeWarning('breakfast', 'closed');
    expect(result).toBe('Breakfast service typically ends at 10:30');
  });

  test('closing_soon urgency returns warning message', () => {
    const result = getMealTimeWarning('lunch', 'closing_soon');
    expect(result).toContain('Lunch service closes soon at 14:30');
  });

  test('active urgency returns empty string', () => {
    expect(getMealTimeWarning('dinner', 'active')).toBe('');
  });

  test('upcoming urgency returns empty string', () => {
    expect(getMealTimeWarning('breakfast', 'upcoming')).toBe('');
  });
});
