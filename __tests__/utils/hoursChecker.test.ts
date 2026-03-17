import { isRestaurantOpen, WeeklyHours } from '../../utils/hoursChecker';

describe('isRestaurantOpen', () => {
  const bakeryHours: WeeklyHours = {
    monday: [{ open: '07:00', close: '14:30' }],
    tuesday: [{ open: '07:00', close: '14:30' }],
    wednesday: [{ open: '07:00', close: '14:30' }],
    thursday: [{ open: '07:00', close: '14:30' }],
    friday: [{ open: '07:00', close: '14:30' }],
    saturday: [{ open: '07:30', close: '15:00' }],
    sunday: 'closed',
  };

  const splitHoursRestaurant: WeeklyHours = {
    monday: [{ open: '12:00', close: '14:30' }, { open: '19:00', close: '22:30' }],
    tuesday: [{ open: '12:00', close: '14:30' }, { open: '19:00', close: '22:30' }],
    wednesday: [{ open: '12:00', close: '14:30' }, { open: '19:00', close: '22:30' }],
    thursday: [{ open: '12:00', close: '14:30' }, { open: '19:00', close: '22:30' }],
    friday: [{ open: '12:00', close: '14:30' }, { open: '19:00', close: '23:00' }],
    saturday: [{ open: '12:00', close: '14:30' }, { open: '19:00', close: '23:00' }],
    sunday: 'closed',
  };

  test('returns true during open hours', () => {
    // Tuesday at 10:00 AM — bakery should be open
    const tuesday10am = new Date('2026-04-14T10:00:00'); // April 14, 2026 is a Tuesday
    expect(isRestaurantOpen(bakeryHours, tuesday10am)).toBe(true);
  });

  test('returns false on closed days', () => {
    // Sunday — bakery is closed
    const sunday10am = new Date('2026-04-12T10:00:00'); // April 12, 2026 is a Sunday
    expect(isRestaurantOpen(bakeryHours, sunday10am)).toBe(false);
  });

  test('returns false outside hours', () => {
    // Tuesday at 16:00 — bakery closes at 14:30
    const tuesday4pm = new Date('2026-04-14T16:00:00');
    expect(isRestaurantOpen(bakeryHours, tuesday4pm)).toBe(false);
  });

  test('returns true when weeklyHours is undefined (backward compat)', () => {
    const anyTime = new Date('2026-04-14T10:00:00');
    expect(isRestaurantOpen(undefined, anyTime)).toBe(true);
  });

  test('handles restaurants with split hours (lunch + dinner)', () => {
    // Monday at 13:00 — lunch service
    const monday1pm = new Date('2026-04-13T13:00:00'); // April 13, 2026 is a Monday
    expect(isRestaurantOpen(splitHoursRestaurant, monday1pm)).toBe(true);

    // Monday at 20:00 — dinner service
    const monday8pm = new Date('2026-04-13T20:00:00');
    expect(isRestaurantOpen(splitHoursRestaurant, monday8pm)).toBe(true);

    // Monday at 16:00 — between services
    const monday4pm = new Date('2026-04-13T16:00:00');
    expect(isRestaurantOpen(splitHoursRestaurant, monday4pm)).toBe(false);
  });

  test('returns false right at closing time', () => {
    // Tuesday at 14:30 — bakery closes at 14:30
    const tuesdayClosing = new Date('2026-04-14T14:30:00');
    expect(isRestaurantOpen(bakeryHours, tuesdayClosing)).toBe(false);
  });

  test('returns true right at opening time', () => {
    // Tuesday at 07:00 — bakery opens at 07:00
    const tuesdayOpening = new Date('2026-04-14T07:00:00');
    expect(isRestaurantOpen(bakeryHours, tuesdayOpening)).toBe(true);
  });
});
