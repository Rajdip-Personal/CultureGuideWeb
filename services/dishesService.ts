/**
 * Dishes Service
 *
 * Provides famous dish recommendations based on cuisine types.
 * Phase 1: Generic cuisine-to-dishes mapping
 * Phase 2: AI-powered restaurant-specific recommendations
 */

export const CUISINE_FAMOUS_DISHES: Record<string, string[]> = {
  // French
  'French': ['Steak Frites', 'Croissants', 'Crème Brûlée', 'Escargot'],
  'French Bistro': ['Coq au Vin', 'Ratatouille', 'French Onion Soup', 'Steak Tartare'],
  'Patisserie': ['Croissants', 'Macarons', 'Éclairs', 'Tarts'],
  'Bakery': ['Sourdough Bread', 'Baguettes', 'Pastries', 'Croissants'],
  'Boulangerie': ['Baguettes', 'Croissants', 'Pain au Chocolat', 'Brioche'],

  // Italian
  'Italian': ['Pizza Margherita', 'Pasta Carbonara', 'Tiramisu', 'Risotto'],
  'Italian Restaurant': ['Pasta', 'Pizza', 'Gelato', 'Tiramisu'],
  'Pizzeria': ['Margherita Pizza', 'Napoletana Pizza', 'Calzone'],

  // Japanese
  'Japanese': ['Sushi', 'Ramen', 'Tempura', 'Miso Soup'],
  'Japanese Restaurant': ['Sushi', 'Sashimi', 'Ramen', 'Teriyaki'],
  'Sushi Bar': ['Nigiri', 'Sashimi', 'Maki Rolls', 'Tempura'],

  // American
  'American': ['Burgers', 'Mac and Cheese', 'BBQ Ribs', 'Buffalo Wings'],
  'American Restaurant': ['Burgers', 'Steaks', 'Fries', 'Milkshakes'],
  'Steakhouse': ['Ribeye', 'Filet Mignon', 'Baked Potato', 'Caesar Salad'],
  'Burger Joint': ['Cheeseburger', 'Bacon Burger', 'Fries', 'Milkshakes'],

  // Mediterranean
  'Mediterranean': ['Falafel', 'Hummus', 'Shawarma', 'Baklava'],
  'Mediterranean Restaurant': ['Mezze Platter', 'Grilled Fish', 'Greek Salad'],
  'Greek': ['Gyros', 'Moussaka', 'Greek Salad', 'Baklava'],
  'Middle Eastern': ['Hummus', 'Shawarma', 'Tabbouleh', 'Falafel'],

  // Asian
  'Chinese': ['Dumplings', 'Fried Rice', 'Kung Pao Chicken', 'Spring Rolls'],
  'Chinese Restaurant': ['Dim Sum', 'Sweet and Sour', 'Chow Mein'],
  'Thai': ['Pad Thai', 'Green Curry', 'Tom Yum Soup', 'Mango Sticky Rice'],
  'Thai Restaurant': ['Pad Thai', 'Red Curry', 'Spring Rolls'],
  'Vietnamese': ['Pho', 'Banh Mi', 'Spring Rolls', 'Vietnamese Coffee'],
  'Korean': ['Bibimbap', 'Korean BBQ', 'Kimchi', 'Bulgogi'],

  // Indian
  'Indian': ['Butter Chicken', 'Naan', 'Samosas', 'Biryani'],
  'Indian Restaurant': ['Curry', 'Tandoori', 'Naan Bread', 'Tikka Masala'],

  // Mexican
  'Mexican': ['Tacos', 'Burritos', 'Guacamole', 'Quesadillas'],
  'Mexican Restaurant': ['Tacos', 'Enchiladas', 'Nachos', 'Fajitas'],

  // Spanish
  'Spanish': ['Paella', 'Tapas', 'Gazpacho', 'Churros'],
  'Spanish Restaurant': ['Paella', 'Patatas Bravas', 'Jamón Ibérico'],
  'Tapas Bar': ['Croquetas', 'Patatas Bravas', 'Gambas al Ajillo'],

  // Cafes & Coffee
  'Cafe': ['Espresso', 'Cappuccino', 'Avocado Toast', 'Quiche'],
  'Coffee Shop': ['Latte', 'Espresso', 'Pastries', 'Sandwiches'],
  'Brunch': ['Eggs Benedict', 'Pancakes', 'Avocado Toast', 'French Toast'],
  'Breakfast': ['Pancakes', 'Omelette', 'French Toast', 'Bacon and Eggs'],

  // Seafood
  'Seafood': ['Grilled Fish', 'Oysters', 'Lobster', 'Fish and Chips'],
  'Seafood Restaurant': ['Fresh Fish', 'Shrimp', 'Crab Cakes', 'Oysters'],

  // Other
  'Vegetarian': ['Veggie Burger', 'Falafel', 'Salads', 'Grain Bowls'],
  'Vegan': ['Plant-Based Bowls', 'Smoothies', 'Vegan Desserts'],
  'Bar': ['Cocktails', 'Beer', 'Bar Snacks', 'Wings'],
  'Wine Bar': ['Wine Selection', 'Cheese Board', 'Charcuterie'],
  'Dessert': ['Ice Cream', 'Cakes', 'Cookies', 'Brownies'],
  'Ice Cream Shop': ['Gelato', 'Sundaes', 'Milkshakes'],
};

/**
 * Get famous dishes for a restaurant based on its cuisine types
 * Returns 2-4 signature dishes
 */
export function getFamousDishes(cuisineTypes: string[]): string[] {
  if (!cuisineTypes || cuisineTypes.length === 0) {
    return [];
  }

  const dishes = new Set<string>();

  // Extract dishes from each cuisine type
  cuisineTypes.forEach((cuisine) => {
    const famousDishes = CUISINE_FAMOUS_DISHES[cuisine];
    if (famousDishes && famousDishes.length > 0) {
      // Add up to 2 dishes per cuisine type to avoid overwhelming
      famousDishes.slice(0, 2).forEach((dish) => dishes.add(dish));
    }
  });

  // Return max 4 dishes
  const result = Array.from(dishes).slice(0, 4);

  // If no dishes found, return generic based on first cuisine
  if (result.length === 0 && cuisineTypes.length > 0) {
    const firstCuisine = cuisineTypes[0];
    // Try partial match
    const partialMatch = Object.keys(CUISINE_FAMOUS_DISHES).find((key) =>
      key.toLowerCase().includes(firstCuisine.toLowerCase())
    );
    if (partialMatch) {
      return CUISINE_FAMOUS_DISHES[partialMatch].slice(0, 3);
    }
  }

  return result;
}

/**
 * Check if a dish name is generic (from our mapping) vs specific (AI-generated)
 * Used to determine if we should enhance with AI in Phase 2
 */
export function isGenericDish(dishName: string): boolean {
  const allGenericDishes = Object.values(CUISINE_FAMOUS_DISHES).flat();
  return allGenericDishes.includes(dishName);
}
