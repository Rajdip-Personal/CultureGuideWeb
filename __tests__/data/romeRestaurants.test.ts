import { getRomeRestaurants, romeRestaurantMetadata, romeSignatureDishes, romeLocalTips } from '../../data/restaurants/rome';

describe('Rome restaurants', () => {
  test('getRomeRestaurants returns 40 restaurants', () => {
    const restaurants = getRomeRestaurants();
    expect(restaurants.length).toBe(40);
  });

  test('all restaurants have cityId rome', () => {
    const restaurants = getRomeRestaurants();
    for (const r of restaurants) {
      expect(r.cityId).toBe('rome');
    }
  });

  test('all restaurants have valid Rome coordinates (lat 41-42)', () => {
    const restaurants = getRomeRestaurants();
    for (const r of restaurants) {
      expect(r.coordinates.latitude).toBeGreaterThanOrEqual(41);
      expect(r.coordinates.latitude).toBeLessThanOrEqual(42);
      expect(r.coordinates.longitude).toBeGreaterThanOrEqual(12);
      expect(r.coordinates.longitude).toBeLessThanOrEqual(13);
    }
  });

  test('all restaurants have weeklyHours', () => {
    const restaurants = getRomeRestaurants();
    for (const r of restaurants) {
      expect(r.weeklyHours).toBeDefined();
    }
  });

  test('all restaurants have signature dishes', () => {
    const ids = Object.keys(romeRestaurantMetadata);
    for (const id of ids) {
      expect(romeSignatureDishes[id]).toBeDefined();
      expect(romeSignatureDishes[id].name).toBeTruthy();
    }
  });

  test('all restaurants have local tips', () => {
    const ids = Object.keys(romeRestaurantMetadata);
    for (const id of ids) {
      expect(romeLocalTips[id]).toBeTruthy();
    }
  });

  test('metadata has 40 entries', () => {
    expect(Object.keys(romeRestaurantMetadata).length).toBe(40);
  });

  test('covers multiple neighborhoods', () => {
    const neighborhoods = new Set(
      Object.values(romeRestaurantMetadata).map(m => m.neighborhood)
    );
    expect(neighborhoods.size).toBeGreaterThanOrEqual(8);
  });

  test('covers multiple restaurant types', () => {
    const types = new Set(
      Object.values(romeRestaurantMetadata).map(m => m.type)
    );
    expect(types.size).toBeGreaterThanOrEqual(4);
  });

  test('Armando al Pantheon is included', () => {
    const restaurants = getRomeRestaurants();
    const armando = restaurants.find(r => r.name.includes('Armando'));
    expect(armando).toBeDefined();
  });

  test('closed days are applied (Armando closed Saturday)', () => {
    const restaurants = getRomeRestaurants();
    const armando = restaurants.find(r => r.name.includes('Armando'));
    expect(armando).toBeDefined();
    expect((armando!.weeklyHours as any).saturday).toBe('closed');
  });
});
