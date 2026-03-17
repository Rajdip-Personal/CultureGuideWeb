export interface Landmark {
  id: string;
  name: string;
  coordinates: { latitude: number; longitude: number };
  aliases: string[]; // Alternative names users might use
  touristMagnitude: number; // 0-100, used for tourist trap detection
}

// Top 10 Paris landmarks covering ~90% of tourist itineraries
export const PARIS_LANDMARKS: Landmark[] = [
  {
    id: 'eiffel-tower',
    name: 'Eiffel Tower',
    coordinates: { latitude: 48.8584, longitude: 2.2945 },
    aliases: ['Tour Eiffel', 'Eiffel', 'La Tour Eiffel', 'eiffel'],
    touristMagnitude: 100 // Maximum tourist density
  },
  {
    id: 'louvre-museum',
    name: 'Louvre Museum',
    coordinates: { latitude: 48.8606, longitude: 2.3376 },
    aliases: ['Louvre', 'Musée du Louvre', 'Le Louvre', 'louvre museum', 'the louvre'],
    touristMagnitude: 95
  },
  {
    id: 'notre-dame',
    name: 'Notre-Dame Cathedral',
    coordinates: { latitude: 48.8530, longitude: 2.3499 },
    aliases: ['Notre Dame', 'Notre-Dame', 'Cathédrale Notre-Dame', 'notre dame cathedral'],
    touristMagnitude: 90
  },
  {
    id: 'arc-de-triomphe',
    name: 'Arc de Triomphe',
    coordinates: { latitude: 48.8738, longitude: 2.2950 },
    aliases: ['Arc de Triomphe de l\'Étoile', 'Triomphe', 'arc de triomphe', 'arch de triomphe', 'arc de triumph', 'arch de triumph', 'arc triomphe', 'arch', 'the arc'],
    touristMagnitude: 85
  },
  {
    id: 'sacre-coeur',
    name: 'Sacré-Cœur Basilica',
    coordinates: { latitude: 48.8867, longitude: 2.3431 },
    aliases: ['Sacré-Cœur', 'Sacre Coeur', 'Basilique du Sacré-Cœur', 'sacre coeur', 'sacred heart'],
    touristMagnitude: 80
  },
  {
    id: 'palace-of-versailles',
    name: 'Palace of Versailles',
    coordinates: { latitude: 48.8049, longitude: 2.1204 },
    aliases: ['Versailles', 'Château de Versailles', 'Versailles Palace', 'versailles'],
    touristMagnitude: 90 // High tourist magnitude despite distance
  },
  {
    id: 'musee-dorsay',
    name: 'Musée d\'Orsay',
    coordinates: { latitude: 48.8599, longitude: 2.3266 },
    aliases: ['Orsay', 'Musée d\'Orsay', 'Orsay Museum', 'd\'orsay', 'musee d\'orsay'],
    touristMagnitude: 75
  },
  {
    id: 'champs-elysees',
    name: 'Champs-Élysées',
    coordinates: { latitude: 48.8698, longitude: 2.3078 },
    aliases: ['Champs Elysees', 'Avenue des Champs-Élysées', 'champs elysees'],
    touristMagnitude: 70
  },
  {
    id: 'pantheon',
    name: 'Panthéon',
    coordinates: { latitude: 48.8462, longitude: 2.3464 },
    aliases: ['Pantheon', 'Le Panthéon', 'pantheon'],
    touristMagnitude: 65
  },
  {
    id: 'sainte-chapelle',
    name: 'Sainte-Chapelle',
    coordinates: { latitude: 48.8554, longitude: 2.3450 },
    aliases: ['Sainte Chapelle', 'La Sainte-Chapelle', 'holy chapel', 'sainte chapelle'],
    touristMagnitude: 70
  }
];

/**
 * Simple string similarity (Levenshtein-like) for fuzzy matching
 */
function similarity(str1: string, str2: string): number {
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;

  if (longer.length === 0) return 1.0;

  // Check if shorter is contained in longer
  if (longer.includes(shorter)) return 0.8;

  // Calculate simple character-based similarity
  let matches = 0;
  for (let i = 0; i < shorter.length; i++) {
    if (longer.includes(shorter[i])) matches++;
  }

  return matches / longer.length;
}

/**
 * Find a landmark by name (case-insensitive, supports aliases, fuzzy matching)
 */
export function findLandmarkByName(name: string): Landmark | null {
  const normalized = name.toLowerCase().trim();

  // Try exact match first
  const exactMatch = PARIS_LANDMARKS.find((landmark) => {
    // Check main name
    if (landmark.name.toLowerCase() === normalized) {
      return true;
    }

    // Check aliases
    return landmark.aliases.some((alias) => alias.toLowerCase() === normalized);
  });

  if (exactMatch) return exactMatch;

  // Try fuzzy match with threshold
  let bestMatch: Landmark | null = null;
  let bestScore = 0;

  for (const landmark of PARIS_LANDMARKS) {
    // Check similarity with main name
    const nameScore = similarity(normalized, landmark.name.toLowerCase());
    if (nameScore > bestScore && nameScore > 0.8) {
      bestScore = nameScore;
      bestMatch = landmark;
    }

    // Check similarity with aliases
    for (const alias of landmark.aliases) {
      const aliasScore = similarity(normalized, alias.toLowerCase());
      if (aliasScore > bestScore && aliasScore > 0.8) {
        bestScore = aliasScore;
        bestMatch = landmark;
      }
    }
  }

  return bestMatch;
}

/**
 * Get landmark by ID
 */
export function getLandmarkById(id: string): Landmark | null {
  return PARIS_LANDMARKS.find((landmark) => landmark.id === id) || null;
}

/**
 * Find nearest landmark to given coordinates
 */
export function findNearestLandmark(coordinates: {
  latitude: number;
  longitude: number;
}): { landmark: Landmark; distance: number } | null {
  let nearest: { landmark: Landmark; distance: number } | null = null;

  for (const landmark of PARIS_LANDMARKS) {
    const distance = calculateDistance(
      coordinates.latitude,
      coordinates.longitude,
      landmark.coordinates.latitude,
      landmark.coordinates.longitude
    );

    if (!nearest || distance < nearest.distance) {
      nearest = { landmark, distance };
    }
  }

  return nearest;
}

/**
 * Calculate distance between two coordinates using Haversine formula
 * @returns distance in meters
 */
function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
}
