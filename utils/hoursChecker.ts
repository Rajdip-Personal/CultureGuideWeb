/**
 * Restaurant Hours Checker
 *
 * Determines if a restaurant is currently open based on weeklyHours data.
 * Assumes times are in the restaurant's local timezone (CET/CEST for Paris/Rome/Venice).
 */

export type DayOfWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

export type WeeklyHours = {
  [day in DayOfWeek]?: { open: string; close: string }[] | 'closed';
};

const DAY_NAMES: DayOfWeek[] = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

/**
 * Check if a restaurant is open at the given time.
 * Returns true if weeklyHours is undefined (backward compatible with curated data that lacks hours).
 */
export function isRestaurantOpen(weeklyHours: WeeklyHours | undefined, currentTime: Date): boolean {
  if (!weeklyHours) return true;

  const dayName = DAY_NAMES[currentTime.getDay()];
  const daySchedule = weeklyHours[dayName];

  if (!daySchedule || daySchedule === 'closed') return false;

  const currentMinutes = currentTime.getHours() * 60 + currentTime.getMinutes();

  for (const window of daySchedule) {
    const openMinutes = parseTime(window.open);
    const closeMinutes = parseTime(window.close);
    if (currentMinutes >= openMinutes && currentMinutes < closeMinutes) {
      return true;
    }
  }

  return false;
}

function parseTime(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

const DAY_LABELS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * Get the next opening time for a restaurant as a human-readable string.
 * Returns null if weeklyHours is undefined or the restaurant is currently open.
 */
export function getNextOpenTime(weeklyHours: WeeklyHours | undefined, currentTime: Date): string | null {
  if (!weeklyHours) return null;
  if (isRestaurantOpen(weeklyHours, currentTime)) return null;

  const currentDayIndex = currentTime.getDay(); // 0=Sunday
  const currentMinutes = currentTime.getHours() * 60 + currentTime.getMinutes();

  // Search up to 7 days ahead (offset=7 covers same weekday next week)
  for (let offset = 0; offset <= 7; offset++) {
    const checkDayIndex = (currentDayIndex + offset) % 7;
    const dayName = DAY_NAMES[checkDayIndex];
    const schedule = weeklyHours[dayName];

    if (!schedule || schedule === 'closed') continue;

    for (const window of schedule) {
      const openMinutes = parseTime(window.open);

      // For today (offset=0), only consider windows that haven't started yet
      if (offset === 0 && openMinutes <= currentMinutes) continue;

      if (offset === 0) {
        return `Opens at ${window.open} today`;
      } else if (offset === 1) {
        return `Opens at ${window.open} tomorrow`;
      } else {
        return `Opens ${DAY_LABELS[checkDayIndex]} at ${window.open}`;
      }
    }
  }

  return null;
}
