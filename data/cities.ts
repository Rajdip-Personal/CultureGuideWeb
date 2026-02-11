import { City } from '../types';

/**
 * Cities available in Culture Guide
 *
 * Currently includes:
 * - Paris, France (43 curated restaurants - manual tier)
 * - Rome, Italy (40 curated restaurants - manual tier)
 * - Venice, Italy (3 template restaurants - AI tier for testing)
 *
 * Future cities can be added here:
 * - London, UK (Tate Modern)
 * - New York, USA (MoMA, Metropolitan Museum of Art)
 * - Amsterdam, Netherlands (Rijksmuseum, Van Gogh Museum)
 */

export const cities: City[] = [
  {
    id: 'paris',
    name: 'Paris',
    country: 'France',
    description: 'The City of Light - renowned for world-class art museums, Impressionist masterpieces, and exceptional culinary experiences',
    coordinates: {
      latitude: 48.8566,
      longitude: 2.3522
    }
  },
  {
    id: 'rome',
    name: 'Rome',
    country: 'Italy',
    description: 'The Eternal City - ancient history, Roman cuisine, and Renaissance art',
    coordinates: {
      latitude: 41.9028,
      longitude: 12.4964
    }
  },
  {
    id: 'venice',
    name: 'Venice',
    country: 'Italy',
    description: 'The Floating City - canals, Venetian cuisine, and unique bacari culture',
    coordinates: {
      latitude: 45.4408,
      longitude: 12.3155
    }
  }
];
