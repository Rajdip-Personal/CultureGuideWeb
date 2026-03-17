import { ItineraryAttraction } from '../types';

interface MealWindow {
  type: 'breakfast' | 'lunch' | 'dinner';
  label: string;
  startMin: number;   // minutes since midnight
  endMin: number;
  duration: number;    // suggested break duration in minutes
}

const MEAL_WINDOWS: MealWindow[] = [
  { type: 'breakfast', label: 'Breakfast Break', startMin: 420, endMin: 600, duration: 45 }, // 7:00 – 10:00
  { type: 'lunch',  label: 'Lunch Break',  startMin: 720,  endMin: 870,  duration: 60 },    // 12:00 – 14:30
  { type: 'dinner', label: 'Dinner Break', startMin: 1140, endMin: 1320, duration: 75 },    // 19:00 – 22:00
];

const MEAL_KEYWORDS = ['lunch', 'dinner', 'breakfast', 'brunch', 'cafe', 'café', 'restaurant', 'bistro', 'trattoria', 'ristorante', 'brasserie'];

/**
 * Parse "H:MM AM/PM" format to minutes since midnight
 */
function parseEstimatedTime(timeStr: string): number | null {
  const match = timeStr.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const period = match[3].toUpperCase();
  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

/**
 * Convert minutes since midnight to "H:MM AM/PM"
 */
function minutesToDisplay(totalMinutes: number): string {
  const mins = totalMinutes % (24 * 60);
  const hours = Math.floor(mins / 60);
  const minutes = mins % 60;
  const period = hours < 12 ? 'AM' : 'PM';
  const displayHours = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
  return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`;
}

/**
 * Check if an attraction name looks like a meal venue
 */
function isMealRelated(name: string): boolean {
  const lower = name.toLowerCase();
  return MEAL_KEYWORDS.some(kw => lower.includes(kw));
}

/**
 * Insert meal break placeholders at the right time slots.
 *
 * Called AFTER calculateSequentialTimes() so every attraction has an estimatedTime.
 * Inserts Breakfast (7:00-10:00), Lunch (12:00-14:30), and Dinner (19:00-22:00)
 * if the itinerary spans those windows and the user hasn't already placed a meal there.
 * Breakfast is placed just before the first attraction.
 */
export function insertMealBreaks(attractions: ItineraryAttraction[]): ItineraryAttraction[] {
  if (attractions.length === 0) return attractions;

  // Parse all attraction times + end times
  const parsed = attractions.map(attr => {
    const startMin = parseEstimatedTime(attr.estimatedTime);
    return {
      attr,
      startMin,
      endMin: startMin != null ? startMin + attr.estimatedDuration : null,
    };
  });

  // Itinerary time range
  const firstStart = parsed[0].startMin;
  const lastEnd = parsed[parsed.length - 1].endMin;
  if (firstStart == null || lastEnd == null) return attractions;

  const result = [...attractions];
  let insertionOffset = 0; // tracks how many items we've inserted to keep indices correct

  for (const meal of MEAL_WINDOWS) {
    // Skip if itinerary doesn't overlap this meal window at all
    // For breakfast: also include if the first attraction starts within 30 min after window ends
    // (people still eat breakfast before a 10:30 AM start)
    if (meal.type === 'breakfast') {
      if (lastEnd <= meal.startMin || firstStart >= meal.endMin + 30) continue;
    } else {
      if (lastEnd <= meal.startMin || firstStart >= meal.endMin) continue;
    }

    // Skip if user already has a meal-related attraction in this window
    const hasMealInWindow = parsed.some(p => {
      if (p.startMin == null) return false;
      const overlapStart = Math.max(p.startMin, meal.startMin);
      const overlapEnd = Math.min((p.endMin ?? p.startMin), meal.endMin);
      if (overlapStart >= overlapEnd) return false;
      return isMealRelated(p.attr.name) || p.attr.isPlaceholder;
    });
    if (hasMealInWindow) continue;

    // Find insertion point: the last attraction that ends before or at the meal window start
    let insertAfterIdx = -1;
    for (let i = 0; i < parsed.length; i++) {
      const endMin = parsed[i].endMin;
      if (endMin != null && endMin <= meal.startMin) {
        insertAfterIdx = i;
      }
    }

    // If no attraction ends before the meal window, insert before the first attraction
    // that starts during or after the meal window
    if (insertAfterIdx === -1) {
      for (let i = 0; i < parsed.length; i++) {
        if (parsed[i].startMin != null && parsed[i].startMin! >= meal.startMin) {
          insertAfterIdx = i - 1; // insert before this one
          break;
        }
      }
    }

    // Determine the meal break time
    const precedingEnd = insertAfterIdx >= 0 ? parsed[insertAfterIdx].endMin : null;
    let mealTime: number;
    if (precedingEnd != null) {
      mealTime = Math.max(precedingEnd, meal.startMin);
    } else if (meal.type === 'breakfast' && firstStart != null) {
      // Place breakfast just before the first attraction
      mealTime = Math.max(firstStart - meal.duration, meal.startMin);
    } else {
      mealTime = meal.startMin;
    }

    // Skip if the meal time falls after the meal window ends (too late for this meal)
    if (mealTime >= meal.endMin) continue;

    const placeholder: ItineraryAttraction = {
      id: `meal-${meal.type}-${Date.now()}`,
      name: meal.label,
      estimatedTime: minutesToDisplay(mealTime),
      estimatedDuration: meal.duration,
      isPlaceholder: true,
      notes: 'Suggested meal break',
    };

    // Insert after the identified index (adjusted for previous insertions)
    const insertAt = insertAfterIdx + 1 + insertionOffset;
    result.splice(insertAt, 0, placeholder);
    insertionOffset++;
  }

  return result;
}
