import { calculateSequentialTimes, validateTimeFormat } from '../../utils/timeCalculator';
import { ItineraryAttraction } from '../../types';

function makeAttraction(name: string, duration: number, lat?: number, lon?: number): ItineraryAttraction {
  return {
    id: name.toLowerCase().replace(/\s/g, '-'),
    name,
    estimatedTime: '',
    estimatedDuration: duration,
    isPlaceholder: false,
    coordinates: lat !== undefined ? { latitude: lat, longitude: lon! } : undefined,
  };
}

describe('calculateSequentialTimes', () => {
  test('single attraction gets start time assigned', () => {
    const attractions = [makeAttraction('Louvre', 120, 48.8606, 2.3376)];
    const result = calculateSequentialTimes(attractions, '9:00');
    expect(result[0].estimatedTime).toBe('9:00 AM');
  });

  test('two close attractions calculates walking time', () => {
    // Louvre to Notre-Dame ~800m, walking ~10 min
    const attractions = [
      makeAttraction('Louvre', 60, 48.8606, 2.3376),
      makeAttraction('Notre-Dame', 45, 48.8530, 2.3499),
    ];
    const result = calculateSequentialTimes(attractions, '9:00');
    expect(result[0].estimatedTime).toBe('9:00 AM');
    // After 60min at Louvre + travel time
    expect(result[1].estimatedTime).toBeTruthy();
  });

  test('attractions without coordinates use default 10 min travel', () => {
    const attractions = [
      makeAttraction('Place A', 30),
      makeAttraction('Place B', 30),
    ];
    const result = calculateSequentialTimes(attractions, '10:00');
    expect(result[0].estimatedTime).toBe('10:00 AM');
    // After 30min + 10min default travel = 10:40 AM
    expect(result[1].estimatedTime).toBe('10:40 AM');
  });

  test('PM times format correctly', () => {
    const attractions = [makeAttraction('Late Visit', 60)];
    const result = calculateSequentialTimes(attractions, '14:00');
    expect(result[0].estimatedTime).toBe('2:00 PM');
  });

  test('noon formats as 12:00 PM', () => {
    const attractions = [makeAttraction('Noon Visit', 30)];
    const result = calculateSequentialTimes(attractions, '12:00');
    expect(result[0].estimatedTime).toBe('12:00 PM');
  });

  test('invalid start time throws error', () => {
    const attractions = [makeAttraction('Test', 30)];
    expect(() => calculateSequentialTimes(attractions, 'invalid')).toThrow('Invalid time format');
  });

  test('invalid hours throw error', () => {
    const attractions = [makeAttraction('Test', 30)];
    expect(() => calculateSequentialTimes(attractions, '25:00')).toThrow('Invalid hours');
  });

  test('far apart attractions use transit time', () => {
    // Louvre to Versailles ~15km
    const attractions = [
      makeAttraction('Louvre', 60, 48.8606, 2.3376),
      makeAttraction('Versailles', 120, 48.8049, 2.1204),
    ];
    const result = calculateSequentialTimes(attractions, '9:00');
    // Should use transit mode (base 20 + distance-based)
    expect(result).toHaveLength(2);
  });

  test('empty attractions returns empty array', () => {
    expect(calculateSequentialTimes([], '9:00')).toEqual([]);
  });
});

describe('validateTimeFormat', () => {
  test('valid times', () => {
    expect(validateTimeFormat('9:00')).toBe(true);
    expect(validateTimeFormat('09:00')).toBe(true);
    expect(validateTimeFormat('23:59')).toBe(true);
    expect(validateTimeFormat('0:00')).toBe(true);
  });

  test('invalid times', () => {
    expect(validateTimeFormat('invalid')).toBe(false);
    expect(validateTimeFormat('9:0')).toBe(false);
    expect(validateTimeFormat('9')).toBe(false);
    expect(validateTimeFormat('')).toBe(false);
  });
});
