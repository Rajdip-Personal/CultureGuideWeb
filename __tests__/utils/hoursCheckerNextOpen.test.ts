/**
 * getNextOpenTime Tests
 *
 * Tests for the getNextOpenTime() function that returns
 * the next opening time as a human-readable string.
 */

import { getNextOpenTime, WeeklyHours } from '../../utils/hoursChecker';

describe('getNextOpenTime', () => {
  it('returns null if weeklyHours is undefined', () => {
    const result = getNextOpenTime(undefined, new Date('2026-04-15T15:00:00'));
    expect(result).toBeNull();
  });

  it('returns null if restaurant is currently open', () => {
    const hours: WeeklyHours = {
      wednesday: [{ open: '12:00', close: '23:00' }],
    };
    // April 15, 2026 is a Wednesday
    const result = getNextOpenTime(hours, new Date('2026-04-15T14:00:00'));
    expect(result).toBeNull();
  });

  it('returns next opening time later today', () => {
    const hours: WeeklyHours = {
      wednesday: [{ open: '18:00', close: '23:00' }],
    };
    // April 15, 2026 is a Wednesday, currently 14:00
    const result = getNextOpenTime(hours, new Date('2026-04-15T14:00:00'));
    expect(result).toBe('Opens at 18:00 today');
  });

  it('returns next opening time tomorrow when closed today', () => {
    const hours: WeeklyHours = {
      wednesday: 'closed',
      thursday: [{ open: '09:00', close: '17:00' }],
    };
    const result = getNextOpenTime(hours, new Date('2026-04-15T14:00:00'));
    expect(result).toBe('Opens at 09:00 tomorrow');
  });

  it('returns day name when next opening is 2+ days away', () => {
    const hours: WeeklyHours = {
      monday: [{ open: '10:00', close: '20:00' }],
      // All other days implicitly undefined (treated as closed)
    };
    // Wednesday April 15, 2026 — next Monday is 5 days away
    const result = getNextOpenTime(hours, new Date('2026-04-15T14:00:00'));
    expect(result).toBe('Opens Monday at 10:00');
  });

  it('handles restaurant closed all day today, next opening later in week', () => {
    const hours: WeeklyHours = {
      wednesday: 'closed',
      friday: [{ open: '11:30', close: '22:00' }],
    };
    const result = getNextOpenTime(hours, new Date('2026-04-15T14:00:00'));
    expect(result).toBe('Opens Friday at 11:30');
  });

  it('returns next opening time when current time is after all windows today', () => {
    const hours: WeeklyHours = {
      wednesday: [{ open: '08:00', close: '14:00' }],
      thursday: [{ open: '08:00', close: '14:00' }],
    };
    // It's 15:00 Wednesday, already past the 14:00 close
    const result = getNextOpenTime(hours, new Date('2026-04-15T15:00:00'));
    expect(result).toBe('Opens at 08:00 tomorrow');
  });

  it('handles split hours — picks the next upcoming window', () => {
    const hours: WeeklyHours = {
      wednesday: [
        { open: '08:00', close: '11:00' },
        { open: '18:00', close: '23:00' },
      ],
    };
    // Currently 14:00, between the two windows
    const result = getNextOpenTime(hours, new Date('2026-04-15T14:00:00'));
    expect(result).toBe('Opens at 18:00 today');
  });

  it('returns null when restaurant is open 7 days (always open)', () => {
    const hours: WeeklyHours = {
      sunday: [{ open: '00:00', close: '23:59' }],
      monday: [{ open: '00:00', close: '23:59' }],
      tuesday: [{ open: '00:00', close: '23:59' }],
      wednesday: [{ open: '00:00', close: '23:59' }],
      thursday: [{ open: '00:00', close: '23:59' }],
      friday: [{ open: '00:00', close: '23:59' }],
      saturday: [{ open: '00:00', close: '23:59' }],
    };
    const result = getNextOpenTime(hours, new Date('2026-04-15T14:00:00'));
    // Should return null since it's currently open
    expect(result).toBeNull();
  });

  it('wraps around to the following week if needed', () => {
    const hours: WeeklyHours = {
      wednesday: [{ open: '08:00', close: '12:00' }],
    };
    // It's Wednesday 15:00, next Wednesday is 7 days away
    // But since it's the same day and past close, next opening should still be next Wednesday
    const result = getNextOpenTime(hours, new Date('2026-04-15T15:00:00'));
    expect(result).toBe('Opens Wednesday at 08:00');
  });
});
