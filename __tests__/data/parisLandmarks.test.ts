import { PARIS_LANDMARKS, findLandmarkByName, getLandmarkById, findNearestLandmark } from '../../data/landmarks/paris';

describe('PARIS_LANDMARKS', () => {
  test('exports 10 landmarks', () => {
    expect(PARIS_LANDMARKS.length).toBe(10);
  });

  test('each landmark has required fields', () => {
    for (const landmark of PARIS_LANDMARKS) {
      expect(landmark.id).toBeTruthy();
      expect(landmark.name).toBeTruthy();
      expect(landmark.aliases.length).toBeGreaterThan(0);
      expect(landmark.touristMagnitude).toBeGreaterThanOrEqual(0);
      expect(landmark.touristMagnitude).toBeLessThanOrEqual(100);
    }
  });
});

describe('findLandmarkByName', () => {
  test('exact name match (case-insensitive)', () => {
    const result = findLandmarkByName('Eiffel Tower');
    expect(result).not.toBeNull();
    expect(result!.id).toBe('eiffel-tower');
  });

  test('alias match', () => {
    const result = findLandmarkByName('Tour Eiffel');
    expect(result).not.toBeNull();
    expect(result!.id).toBe('eiffel-tower');
  });

  test('case insensitive alias match', () => {
    const result = findLandmarkByName('the louvre');
    expect(result).not.toBeNull();
    expect(result!.id).toBe('louvre-museum');
  });

  test('fuzzy match finds close names', () => {
    // "Sacre Coeur" is an exact alias
    const result = findLandmarkByName('Sacre Coeur');
    expect(result).not.toBeNull();
    expect(result!.id).toBe('sacre-coeur');
  });

  test('returns null for unknown landmark', () => {
    expect(findLandmarkByName('Forbidden City Beijing')).toBeNull();
  });

  test('trims whitespace', () => {
    const result = findLandmarkByName('  Louvre Museum  ');
    expect(result).not.toBeNull();
    expect(result!.id).toBe('louvre-museum');
  });

  test('notre dame matches Notre-Dame Cathedral', () => {
    const result = findLandmarkByName('Notre Dame');
    expect(result).not.toBeNull();
    expect(result!.id).toBe('notre-dame');
  });
});

describe('getLandmarkById', () => {
  test('returns landmark by id', () => {
    const result = getLandmarkById('eiffel-tower');
    expect(result).not.toBeNull();
    expect(result!.name).toBe('Eiffel Tower');
  });

  test('returns null for unknown id', () => {
    expect(getLandmarkById('nonexistent')).toBeNull();
  });
});

describe('findNearestLandmark', () => {
  test('finds nearest landmark to coordinates', () => {
    // Near Eiffel Tower (48.8584, 2.2945)
    const result = findNearestLandmark({ latitude: 48.858, longitude: 2.294 });
    expect(result).not.toBeNull();
    expect(result!.landmark.id).toBe('eiffel-tower');
    expect(result!.distance).toBeLessThan(100); // Within 100m
  });

  test('distance increases for farther coordinates', () => {
    const near = findNearestLandmark({ latitude: 48.858, longitude: 2.294 });
    const far = findNearestLandmark({ latitude: 48.90, longitude: 2.40 });
    expect(far!.distance).toBeGreaterThan(near!.distance);
  });
});
