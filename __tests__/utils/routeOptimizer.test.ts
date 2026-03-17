import { optimizeTourRoute, calculateTotalTime, calculateRemainingTime, formatTime } from '../../utils/routeOptimizer';
import { Artwork } from '../../types';

function makeArtwork(id: string, floor: number, room: string, x?: number, y?: number, viewingMinutes = 5): Artwork {
  return {
    id,
    title: `Artwork ${id}`,
    artist: 'Test Artist',
    year: '2000',
    description: 'Test',
    location: {
      floor,
      room,
      coordinates: x !== undefined ? { x, y: y! } : undefined,
    },
    imageUrl: '',
    museumId: 'test-museum',
    estimatedViewingMinutes: viewingMinutes,
  } as Artwork;
}

describe('optimizeTourRoute', () => {
  test('empty selection returns empty route', () => {
    const artworks = [makeArtwork('a1', 1, 'Room 1', 10, 10)];
    expect(optimizeTourRoute(artworks, [])).toEqual([]);
  });

  test('single artwork returns route with order 1', () => {
    const artworks = [makeArtwork('a1', 1, 'Room 1', 10, 10)];
    const route = optimizeTourRoute(artworks, ['a1']);
    expect(route).toHaveLength(1);
    expect(route[0].artworkId).toBe('a1');
    expect(route[0].order).toBe(1);
    expect(route[0].floor).toBe(1);
  });

  test('groups artworks by floor (ascending)', () => {
    const artworks = [
      makeArtwork('a1', 2, 'Room A', 10, 10),
      makeArtwork('a2', 1, 'Room B', 20, 20),
      makeArtwork('a3', 2, 'Room C', 30, 30),
    ];
    const route = optimizeTourRoute(artworks, ['a1', 'a2', 'a3']);
    // Floor 1 first, then floor 2
    expect(route[0].floor).toBe(1);
    expect(route[1].floor).toBe(2);
    expect(route[2].floor).toBe(2);
  });

  test('nearest-neighbor optimization within floor', () => {
    const artworks = [
      makeArtwork('a1', 1, 'Room A', 0, 0),
      makeArtwork('a2', 1, 'Room B', 90, 90),  // Far from a1
      makeArtwork('a3', 1, 'Room C', 10, 10),   // Close to a1
    ];
    const route = optimizeTourRoute(artworks, ['a1', 'a2', 'a3']);
    // Should visit a1 -> a3 (closest) -> a2
    expect(route[0].artworkId).toBe('a1');
    expect(route[1].artworkId).toBe('a3');
    expect(route[2].artworkId).toBe('a2');
  });

  test('floor change adds 2 minutes', () => {
    const artworks = [
      makeArtwork('a1', 1, 'Room A', 10, 10, 10),
      makeArtwork('a2', 2, 'Room B', 20, 20, 10),
    ];
    const route = optimizeTourRoute(artworks, ['a1', 'a2']);
    // a1: 10min viewing, a2: 10min + 2min floor change = 22 cumulative
    expect(route[1].estimatedCumulativeMinutes).toBe(22);
  });

  test('no floor change adds no extra time', () => {
    const artworks = [
      makeArtwork('a1', 1, 'Room A', 10, 10, 10),
      makeArtwork('a2', 1, 'Room B', 20, 20, 10),
    ];
    const route = optimizeTourRoute(artworks, ['a1', 'a2']);
    expect(route[1].estimatedCumulativeMinutes).toBe(20);
  });

  test('user location reorders floors to start from user floor', () => {
    const artworks = [
      makeArtwork('a1', 1, 'Room A', 10, 10),
      makeArtwork('a2', 2, 'Room B', 20, 20),
      makeArtwork('a3', 3, 'Room C', 30, 30),
    ];
    const route = optimizeTourRoute(artworks, ['a1', 'a2', 'a3'], { floor: 2, room: 'Room B' });
    // Should start from floor 2, then 3, then 1
    expect(route[0].floor).toBe(2);
    expect(route[1].floor).toBe(3);
    expect(route[2].floor).toBe(1);
  });

  test('artworks without coordinates preserve original order', () => {
    const artworks = [
      makeArtwork('a1', 1, 'Room A'),
      makeArtwork('a2', 1, 'Room B'),
      makeArtwork('a3', 1, 'Room C'),
    ];
    const route = optimizeTourRoute(artworks, ['a1', 'a2', 'a3']);
    expect(route[0].artworkId).toBe('a1');
    expect(route[1].artworkId).toBe('a2');
    expect(route[2].artworkId).toBe('a3');
  });

  test('user room matching starts from matched artwork', () => {
    const artworks = [
      makeArtwork('a1', 1, 'Room A', 10, 10),
      makeArtwork('a2', 1, 'Room B', 50, 50),
      makeArtwork('a3', 1, 'Room C', 20, 20),
    ];
    const route = optimizeTourRoute(artworks, ['a1', 'a2', 'a3'], { floor: 1, room: 'Room B' });
    // Should start from a2 (Room B matches user location)
    expect(route[0].artworkId).toBe('a2');
  });
});

describe('calculateTotalTime', () => {
  test('empty route returns 0', () => {
    expect(calculateTotalTime([])).toBe(0);
  });

  test('returns last item cumulative minutes', () => {
    const route = [
      { artworkId: 'a1', order: 1, floor: 1, estimatedCumulativeMinutes: 5 },
      { artworkId: 'a2', order: 2, floor: 1, estimatedCumulativeMinutes: 15 },
    ];
    expect(calculateTotalTime(route)).toBe(15);
  });
});

describe('calculateRemainingTime', () => {
  const route = [
    { artworkId: 'a1', order: 1, floor: 1, estimatedCumulativeMinutes: 5 },
    { artworkId: 'a2', order: 2, floor: 1, estimatedCumulativeMinutes: 12 },
    { artworkId: 'a3', order: 3, floor: 2, estimatedCumulativeMinutes: 20 },
  ];

  test('no artworks visited returns total time', () => {
    expect(calculateRemainingTime(route, [])).toBe(20);
  });

  test('all artworks visited returns 0', () => {
    expect(calculateRemainingTime(route, ['a1', 'a2', 'a3'])).toBe(0);
  });

  test('partially visited returns remaining', () => {
    expect(calculateRemainingTime(route, ['a1'])).toBe(20 - 5);
  });
});

describe('formatTime', () => {
  test('minutes only', () => {
    expect(formatTime(45)).toBe('45m');
  });

  test('hours only', () => {
    expect(formatTime(120)).toBe('2h');
  });

  test('hours and minutes', () => {
    expect(formatTime(85)).toBe('1h 25m');
  });

  test('less than 60', () => {
    expect(formatTime(30)).toBe('30m');
  });
});
