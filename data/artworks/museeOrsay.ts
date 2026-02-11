import { Artwork } from '../../types';

/**
 * 20 Most Famous Artworks at Musée d'Orsay
 *
 * Floor Layout (based on actual map):
 * - Floor 5 (Top - Blue section): y = 10-35%, Post-Impressionism
 * - Floor 2 (Middle - Blue section): y = 40-65%, Impressionism
 * - Floor 0 (Ground - Red section): y = 70-95%, Realism & Early works
 *
 * X coordinates span left (15%) to right (85%) of the map
 */

export const museeOrsayArtworks: Artwork[] = [
  {
    id: 'bal-du-moulin-galette',
    title: 'Bal du moulin de la Galette',
    artist: 'Pierre-Auguste Renoir',
    year: '1876',
    description: 'One of Impressionism\'s most celebrated masterpieces, this painting captures a typical Sunday afternoon at the Moulin de la Galette in Montmartre. Renoir depicts Parisians dancing, drinking, and socializing in the dappled sunlight beneath the trees.',
    location: {
      floor: 5,
      room: 'Room 32',
      coordinates: { x: 35, y: 20 } // Floor 5, left-center area
    },
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/40/Auguste_Renoir_-_Dance_at_Le_Moulin_de_la_Galette_-_Google_Art_Project.jpg/1280px-Auguste_Renoir_-_Dance_at_Le_Moulin_de_la_Galette_-_Google_Art_Project.jpg',
    museumId: 'musee-orsay',
    estimatedViewingMinutes: 10
  },
  {
    id: 'starry-night-rhone',
    title: 'Starry Night Over the Rhône',
    artist: 'Vincent van Gogh',
    year: '1888',
    description: 'Painted in Arles, this work depicts the night sky over the Rhône River with gas lamps reflected in the water. Van Gogh created this during a prolific period, shortly before his more famous "The Starry Night."',
    location: {
      floor: 5,
      room: 'Room 35',
      coordinates: { x: 65, y: 18 } // Floor 5, right-center area
    },
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/94/Starry_Night_Over_the_Rhone.jpg/1280px-Starry_Night_Over_the_Rhone.jpg',
    museumId: 'musee-orsay',
    estimatedViewingMinutes: 8
  },
  {
    id: 'olympia',
    title: 'Olympia',
    artist: 'Édouard Manet',
    year: '1863',
    description: 'A controversial painting that caused a scandal when first exhibited. Manet\'s bold depiction of a reclining nude woman, attended by a servant, challenged traditional representations and helped pave the way for modern art.',
    location: {
      floor: 0,
      room: 'Room 14',
      coordinates: { x: 50, y: 80 } // Floor 0, center area
    },
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/Edouard_Manet_-_Olympia_-_Google_Art_Project_3.jpg/1280px-Edouard_Manet_-_Olympia_-_Google_Art_Project_3.jpg',
    museumId: 'musee-orsay',
    estimatedViewingMinutes: 10
  },
  {
    id: 'bedroom-arles',
    title: 'Bedroom in Arles',
    artist: 'Vincent van Gogh',
    year: '1889',
    description: 'Van Gogh created three versions of this painting, depicting his bedroom in the Yellow House in Arles. The bold colors and seemingly simple composition reveal the artist\'s emotional state and innovative use of perspective.',
    location: {
      floor: 5,
      room: 'Room 35',
      coordinates: { x: 70, y: 22 } // Floor 5, right area, near starry night
    },
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/76/Vincent_van_Gogh_-_De_slaapkamer_-_Google_Art_Project.jpg/1280px-Vincent_van_Gogh_-_De_slaapkamer_-_Google_Art_Project.jpg',
    museumId: 'musee-orsay',
    estimatedViewingMinutes: 8
  },
  {
    id: 'floor-scrapers',
    title: 'The Floor Scrapers',
    artist: 'Gustave Caillebotte',
    year: '1875',
    description: 'A groundbreaking work depicting manual laborers at work, scraping parquet floors. Caillebotte\'s realistic portrayal of working-class subjects and dramatic perspective was revolutionary for its time.',
    location: {
      floor: 5,
      room: 'Room 30',
      coordinates: { x: 28, y: 25 } // Floor 5, left area
    },
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e6/Gustave_Caillebotte_-_The_Floor_Planers_-_Google_Art_Project.jpg/1280px-Gustave_Caillebotte_-_The_Floor_Planers_-_Google_Art_Project.jpg',
    museumId: 'musee-orsay',
    estimatedViewingMinutes: 7
  },
  {
    id: 'gleaners',
    title: 'The Gleaners',
    artist: 'Jean-François Millet',
    year: '1857',
    description: 'This iconic painting depicts three peasant women gleaning a field after harvest. Millet\'s dignified portrayal of rural labor was both celebrated and controversial, symbolizing social concerns of the era.',
    location: {
      floor: 0,
      room: 'Room 4',
      coordinates: { x: 30, y: 85 } // Floor 0, left-center
    },
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1f/Jean-Fran%C3%A7ois_Millet_-_Gleaners_-_Google_Art_Project_2.jpg/1280px-Jean-Fran%C3%A7ois_Millet_-_Gleaners_-_Google_Art_Project_2.jpg',
    museumId: 'musee-orsay',
    estimatedViewingMinutes: 8
  },
  {
    id: 'luncheon-grass',
    title: 'Luncheon on the Grass',
    artist: 'Édouard Manet',
    year: '1863',
    description: 'One of the most controversial paintings of the 19th century, showing a nude woman casually seated with fully dressed men. The painting\'s bold composition and subject matter shocked the Paris Salon jury.',
    location: {
      floor: 0,
      room: 'Room 14',
      coordinates: { x: 45, y: 78 } // Floor 0, center-left, near Olympia
    },
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/90/Edouard_Manet_-_Luncheon_on_the_Grass_-_Google_Art_Project.jpg/1280px-Edouard_Manet_-_Luncheon_on_the_Grass_-_Google_Art_Project.jpg',
    museumId: 'musee-orsay',
    estimatedViewingMinutes: 10
  },
  {
    id: 'poppy-field',
    title: 'Poppy Field',
    artist: 'Claude Monet',
    year: '1873',
    description: 'A quintessential Impressionist landscape capturing a summer day in Argenteuil. Monet\'s loose brushwork and vibrant color palette perfectly capture the ephemeral beauty of wildflowers swaying in the breeze.',
    location: {
      floor: 5,
      room: 'Room 32',
      coordinates: { x: 42, y: 15 } // Floor 5, center-left
    },
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/29/Claude_Monet_-_Poppy_Field_%28Mus%C3%A9e_d%27Orsay%29.jpg/1280px-Claude_Monet_-_Poppy_Field_%28Mus%C3%A9e_d%27Orsay%29.jpg',
    museumId: 'musee-orsay',
    estimatedViewingMinutes: 7
  },
  {
    id: 'dance-class',
    title: 'The Dance Class',
    artist: 'Edgar Degas',
    year: '1874',
    description: 'Degas captures a ballet rehearsal with remarkable detail and composition. His fascination with dancers and backstage life produced some of the most celebrated images of 19th-century Paris.',
    location: {
      floor: 5,
      room: 'Room 31',
      coordinates: { x: 55, y: 28 } // Floor 5, center-right
    },
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3f/Edgar_Degas_-_The_Dance_Class_-_Google_Art_Project.jpg/1280px-Edgar_Degas_-_The_Dance_Class_-_Google_Art_Project.jpg',
    museumId: 'musee-orsay',
    estimatedViewingMinutes: 8
  },
  {
    id: 'self-portrait-1889',
    title: 'Self-Portrait',
    artist: 'Vincent van Gogh',
    year: '1889',
    description: 'Created during Van Gogh\'s stay at the asylum in Saint-Rémy, this haunting self-portrait shows the artist\'s intense gaze and swirling brushwork characteristic of his late period.',
    location: {
      floor: 5,
      room: 'Room 35',
      coordinates: { x: 75, y: 18 } // Floor 5, right area, with other Van Goghs
    },
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b2/Vincent_van_Gogh_-_Self-Portrait_-_Google_Art_Project.jpg/1280px-Vincent_van_Gogh_-_Self-Portrait_-_Google_Art_Project.jpg',
    museumId: 'musee-orsay',
    estimatedViewingMinutes: 7
  },
  {
    id: 'woman-parasol',
    title: 'Woman with a Parasol',
    artist: 'Claude Monet',
    year: '1875',
    description: 'Monet\'s wife Camille and their son Jean are captured in this breezy outdoor scene. The painting exemplifies Impressionism\'s focus on light, atmosphere, and capturing a fleeting moment.',
    location: {
      floor: 2,
      room: 'Room 29',
      coordinates: { x: 48, y: 52 } // Floor 2, center
    },
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/Claude_Monet_-_Woman_with_a_Parasol_-_Madame_Monet_and_Her_Son_-_Google_Art_Project.jpg/1280px-Claude_Monet_-_Woman_with_a_Parasol_-_Madame_Monet_and_Her_Son_-_Google_Art_Project.jpg',
    museumId: 'musee-orsay',
    estimatedViewingMinutes: 7
  },
  {
    id: 'whistlers-mother',
    title: "Whistler's Mother",
    artist: 'James McNeill Whistler',
    year: '1871',
    description: 'Officially titled "Arrangement in Grey and Black No. 1," this iconic portrait of the artist\'s mother has become one of the most famous American paintings, symbolizing motherhood and devotion.',
    location: {
      floor: 0,
      room: 'Room 13',
      coordinates: { x: 62, y: 82 } // Floor 0, right-center
    },
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/Whistlers_Mother_high_res.jpg/1280px-Whistlers_Mother_high_res.jpg',
    museumId: 'musee-orsay',
    estimatedViewingMinutes: 8
  },
  {
    id: 'card-players',
    title: 'The Card Players',
    artist: 'Paul Cézanne',
    year: '1892-1895',
    description: 'Part of a series depicting Provençal peasants playing cards, this work showcases Cézanne\'s revolutionary approach to form and composition that would influence the development of Cubism.',
    location: {
      floor: 5,
      room: 'Room 36',
      coordinates: { x: 80, y: 30 } // Floor 5, far right
    },
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/66/Paul_C%C3%A9zanne%2C_1892-95%2C_Les_joueurs_de_carte_%28The_Card_Players%29%2C_60_x_73_cm%2C_oil_on_canvas%2C_Mus%C3%A9e_d%27Orsay%2C_Paris.jpg/1280px-thumbnail.jpg',
    museumId: 'musee-orsay',
    estimatedViewingMinutes: 8
  },
  {
    id: 'origin-of-world',
    title: 'The Origin of the World',
    artist: 'Gustave Courbet',
    year: '1866',
    description: 'One of the most controversial paintings in art history, this explicit nude challenged conventions and remained hidden from public view for over a century. Today it\'s recognized as a masterwork of Realist art.',
    location: {
      floor: 0,
      room: 'Room 7',
      coordinates: { x: 38, y: 88 } // Floor 0, left area
    },
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f6/Gustave_Courbet_-_L%27Origine_du_monde.jpg/1280px-Gustave_Courbet_-_L%27Origine_du_monde.jpg',
    museumId: 'musee-orsay',
    estimatedViewingMinutes: 6
  },
  {
    id: 'gare-saint-lazare',
    title: 'The Gare Saint-Lazare',
    artist: 'Claude Monet',
    year: '1877',
    description: 'Monet\'s series of paintings depicting the modern railway station captures steam, light, and the industrial age. This work shows his interest in contemporary life and atmospheric effects.',
    location: {
      floor: 5,
      room: 'Room 32',
      coordinates: { x: 38, y: 33 } // Floor 5, left area
    },
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/22/Claude_Monet_-_La_Gare_Saint-Lazare_-_Google_Art_Project.jpg/1280px-Claude_Monet_-_La_Gare_Saint-Lazare_-_Google_Art_Project.jpg',
    museumId: 'musee-orsay',
    estimatedViewingMinutes: 7
  },
  {
    id: 'moulin-rouge',
    title: 'At the Moulin Rouge',
    artist: 'Henri de Toulouse-Lautrec',
    year: '1892-1895',
    description: 'Toulouse-Lautrec captured the vibrant nightlife of Montmartre with bold colors and dynamic composition. His unique perspective as both participant and observer created iconic images of Belle Époque Paris.',
    location: {
      floor: 5,
      room: 'Room 37',
      coordinates: { x: 22, y: 30 } // Floor 5, far left
    },
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/89/Henri_de_Toulouse-Lautrec_-_At_the_Moulin_Rouge_-_Google_Art_Project.jpg/1280px-Henri_de_Toulouse-Lautrec_-_At_the_Moulin_Rouge_-_Google_Art_Project.jpg',
    museumId: 'musee-orsay',
    estimatedViewingMinutes: 8
  },
  {
    id: 'absinthe',
    title: 'The Absinthe Drinker',
    artist: 'Edgar Degas',
    year: '1876',
    description: 'A haunting portrayal of urban alienation in a Parisian café. The subjects appear lost in their own worlds, separated despite their proximity, capturing the loneliness of modern city life.',
    location: {
      floor: 5,
      room: 'Room 31',
      coordinates: { x: 58, y: 24 } // Floor 5, center-right, near Dance Class
    },
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0c/Edgar_Degas_-_In_a_Caf%C3%A9_-_Google_Art_Project_2.jpg/1280px-Edgar_Degas_-_In_a_Caf%C3%A9_-_Google_Art_Project_2.jpg',
    museumId: 'musee-orsay',
    estimatedViewingMinutes: 7
  },
  {
    id: 'olympe',
    title: 'Woman Reading',
    artist: 'Berthe Morisot',
    year: '1873',
    description: 'Morisot, one of the few female Impressionists, brought a unique perspective to domestic scenes. Her light touch and intimate subjects challenged gender norms in the male-dominated art world.',
    location: {
      floor: 5,
      room: 'Room 33',
      coordinates: { x: 48, y: 20 } // Floor 5, center
    },
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f4/Berthe_Morisot_-_The_Artist%27s_Sister_at_a_Window_-_Google_Art_Project.jpg/1280px-Berthe_Morisot_-_The_Artist%27s_Sister_at_a_Window_-_Google_Art_Project.jpg',
    museumId: 'musee-orsay',
    estimatedViewingMinutes: 6
  },
  {
    id: 'circus',
    title: 'The Circus',
    artist: 'Georges Seurat',
    year: '1891',
    description: 'Seurat\'s final painting, left unfinished at his death, exemplifies his Pointillist technique. The dynamic circus scene with its geometric composition shows his scientific approach to color and movement.',
    location: {
      floor: 5,
      room: 'Room 34',
      coordinates: { x: 62, y: 32 } // Floor 5, right area
    },
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9c/Georges_Seurat_-_Le_Cirque_-_Google_Art_Project.jpg/1280px-Georges_Seurat_-_Le_Cirque_-_Google_Art_Project.jpg',
    museumId: 'musee-orsay',
    estimatedViewingMinutes: 8
  },
  {
    id: 'rouen-cathedral',
    title: 'Rouen Cathedral',
    artist: 'Claude Monet',
    year: '1894',
    description: 'Part of Monet\'s famous series capturing the cathedral façade at different times of day. These paintings showcase his obsession with light\'s transformative effects on a single subject.',
    location: {
      floor: 5,
      room: 'Room 32',
      coordinates: { x: 45, y: 26 } // Floor 5, center-left area
    },
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Claude_Monet_-_Rouen_Cathedral%2C_West_Fa%C3%A7ade.jpg/1280px-Claude_Monet_-_Rouen_Cathedral%2C_West_Fa%C3%A7ade.jpg',
    museumId: 'musee-orsay',
    estimatedViewingMinutes: 7
  },
];
