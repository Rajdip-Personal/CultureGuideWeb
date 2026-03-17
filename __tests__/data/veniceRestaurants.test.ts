import { getVeniceRestaurants, veniceRestaurantMetadata, veniceSignatureDishes, veniceLocalTips } from '../../data/restaurants/venice';

describe('Venice restaurants', () => {
  test('getVeniceRestaurants returns 15 restaurants', () => {
    const restaurants = getVeniceRestaurants();
    expect(restaurants.length).toBe(15);
  });

  test('all restaurants have cityId venice', () => {
    const restaurants = getVeniceRestaurants();
    for (const r of restaurants) {
      expect(r.cityId).toBe('venice');
    }
  });

  test('all restaurants have valid Venice coordinates (lat 45-46)', () => {
    const restaurants = getVeniceRestaurants();
    for (const r of restaurants) {
      expect(r.coordinates.latitude).toBeGreaterThanOrEqual(45);
      expect(r.coordinates.latitude).toBeLessThanOrEqual(46);
      expect(r.coordinates.longitude).toBeGreaterThanOrEqual(12);
      expect(r.coordinates.longitude).toBeLessThanOrEqual(13);
    }
  });

  test('all restaurants have weeklyHours', () => {
    const restaurants = getVeniceRestaurants();
    for (const r of restaurants) {
      expect(r.weeklyHours).toBeDefined();
    }
  });

  test('all restaurants have signature dishes', () => {
    const ids = Object.keys(veniceRestaurantMetadata);
    for (const id of ids) {
      expect(veniceSignatureDishes[id]).toBeDefined();
      expect(veniceSignatureDishes[id].name).toBeTruthy();
    }
  });

  test('all restaurants have local tips', () => {
    const ids = Object.keys(veniceRestaurantMetadata);
    for (const id of ids) {
      expect(veniceLocalTips[id]).toBeTruthy();
    }
  });

  test('metadata has 15 entries', () => {
    expect(Object.keys(veniceRestaurantMetadata).length).toBe(15);
  });

  test('covers multiple neighborhoods', () => {
    const neighborhoods = new Set(
      Object.values(veniceRestaurantMetadata).map(m => m.neighborhood)
    );
    expect(neighborhoods.size).toBeGreaterThanOrEqual(4);
  });

  test('covers multiple restaurant types', () => {
    const types = new Set(
      Object.values(veniceRestaurantMetadata).map(m => m.type)
    );
    expect(types.size).toBeGreaterThanOrEqual(3);
  });

  test('All Arco is included', () => {
    const restaurants = getVeniceRestaurants();
    const allArco = restaurants.find(r => r.name.includes('Arco'));
    expect(allArco).toBeDefined();
  });
});
