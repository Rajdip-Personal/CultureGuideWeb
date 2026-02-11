import { Exhibit, Museum } from '../types';

export const sampleExhibits: Exhibit[] = [
  {
    id: '1',
    title: 'Ancient Egypt',
    description: 'Explore the mysteries of ancient Egyptian civilization through artifacts, mummies, and hieroglyphics.',
    category: 'History',
    location: 'Hall A',
  },
  {
    id: '2',
    title: 'Renaissance Art',
    description: 'Masterpieces from the Renaissance period featuring works by Da Vinci, Michelangelo, and Raphael.',
    category: 'Art',
    location: 'Gallery 2',
  },
  {
    id: '3',
    title: 'Dinosaurs & Fossils',
    description: 'Journey through the prehistoric era with complete dinosaur skeletons and fossil specimens.',
    category: 'Natural History',
    location: 'East Wing',
  },
];

export const sampleMuseums: Museum[] = [
  {
    id: 'm1',
    name: 'National Culture Museum',
    address: '123 Museum Ave, City, State',
    description: 'A comprehensive collection of cultural artifacts from around the world.',
    exhibits: sampleExhibits,
  },
];
