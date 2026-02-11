import { Artwork, ArtworkRoute } from '../types';

/**
 * Optimizes tour route using floor grouping and distance minimization
 *
 * Algorithm:
 * 1. Filter artworks by selected IDs
 * 2. If user location provided, start from nearest artwork
 * 3. Group by floor (ascending order from starting floor)
 * 4. Within each floor: sort by Euclidean distance (greedy nearest-neighbor)
 * 5. Assign sequential order numbers
 * 6. Calculate cumulative viewing time (viewing minutes + 2 min per floor change)
 *
 * @param artworks - All available artworks
 * @param selectedIds - IDs of artworks selected for the tour
 * @param userLocation - Optional user's current location {floor, room}
 * @returns Optimized route with order and time estimates
 */
export function optimizeTourRoute(
  artworks: Artwork[],
  selectedIds: string[],
  userLocation?: { floor: number; room: string }
): ArtworkRoute[] {
  // Step 1: Filter artworks by selected IDs
  const selectedArtworks = artworks.filter((artwork) =>
    selectedIds.includes(artwork.id)
  );

  if (selectedArtworks.length === 0) {
    return [];
  }

  // Step 2: Group by floor
  const artworksByFloor = groupByFloor(selectedArtworks);

  // Step 3: Optimize route within each floor and combine
  const optimizedArtworks: Artwork[] = [];

  // Sort floors based on user's starting floor if provided
  let floors = Object.keys(artworksByFloor)
    .map(Number)
    .sort((a, b) => a - b);

  // If user location provided, reorder floors to start from user's floor
  if (userLocation) {
    const userFloor = userLocation.floor;
    const userFloorIndex = floors.indexOf(userFloor);

    if (userFloorIndex !== -1) {
      // Reorder: start from user's floor, then go up, then go down
      const floorsAbove = floors.filter(f => f > userFloor).sort((a, b) => a - b);
      const floorsBelow = floors.filter(f => f < userFloor).sort((a, b) => b - a);
      floors = [userFloor, ...floorsAbove, ...floorsBelow];
    }
  }

  // Step 4: Optimize route for each floor
  for (const floor of floors) {
    const floorArtworks = artworksByFloor[floor];

    // If this is the user's starting floor, start from nearest artwork
    if (userLocation && floor === userLocation.floor) {
      const optimizedFloorArtworks = optimizeFloorRouteFromLocation(
        floorArtworks,
        userLocation.room
      );
      optimizedArtworks.push(...optimizedFloorArtworks);
    } else {
      const optimizedFloorArtworks = optimizeFloorRoute(floorArtworks);
      optimizedArtworks.push(...optimizedFloorArtworks);
    }
  }

  // Step 4 & 5: Assign order numbers and calculate cumulative time
  const route: ArtworkRoute[] = [];
  let cumulativeMinutes = 0;
  let previousFloor: number | null = null;

  for (let i = 0; i < optimizedArtworks.length; i++) {
    const artwork = optimizedArtworks[i];

    // Add viewing time
    cumulativeMinutes += artwork.estimatedViewingMinutes;

    // Add floor transition time (2 minutes per floor change)
    if (previousFloor !== null && previousFloor !== artwork.location.floor) {
      cumulativeMinutes += 2;
    }

    route.push({
      artworkId: artwork.id,
      order: i + 1,
      floor: artwork.location.floor,
      estimatedCumulativeMinutes: cumulativeMinutes,
    });

    previousFloor = artwork.location.floor;
  }

  return route;
}

/**
 * Groups artworks by floor number
 */
function groupByFloor(artworks: Artwork[]): { [floor: number]: Artwork[] } {
  const grouped: { [floor: number]: Artwork[] } = {};

  for (const artwork of artworks) {
    const floor = artwork.location.floor;
    if (!grouped[floor]) {
      grouped[floor] = [];
    }
    grouped[floor].push(artwork);
  }

  return grouped;
}

/**
 * Optimizes route within a single floor using greedy nearest-neighbor algorithm
 * If coordinates are not available, preserves original order
 */
function optimizeFloorRoute(artworks: Artwork[]): Artwork[] {
  if (artworks.length <= 1) {
    return artworks;
  }

  // Check if all artworks have coordinates
  const hasCoordinates = artworks.every(
    (a) => a.location.coordinates?.x !== undefined && a.location.coordinates?.y !== undefined
  );

  // If no coordinates, preserve original order
  if (!hasCoordinates) {
    return artworks;
  }

  // Greedy nearest-neighbor algorithm
  const optimized: Artwork[] = [];
  const remaining = [...artworks];

  // Start with the first artwork
  let current = remaining.shift()!;
  optimized.push(current);

  // Find nearest neighbor for each step
  while (remaining.length > 0) {
    let nearestIndex = 0;
    let nearestDistance = Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const distance = calculateEuclideanDistance(current, remaining[i]);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestIndex = i;
      }
    }

    current = remaining.splice(nearestIndex, 1)[0];
    optimized.push(current);
  }

  return optimized;
}

/**
 * Optimizes route starting from nearest artwork to user's current room
 * Falls back to standard optimization if room matching fails
 */
function optimizeFloorRouteFromLocation(
  artworks: Artwork[],
  userRoom: string
): Artwork[] {
  if (artworks.length <= 1) {
    return artworks;
  }

  // Find artwork in or nearest to user's current room
  let startingArtwork = artworks.find(
    (a) => a.location.room.toLowerCase().includes(userRoom.toLowerCase()) ||
           userRoom.toLowerCase().includes(a.location.room.toLowerCase())
  );

  // If no room match found, use standard optimization
  if (!startingArtwork) {
    return optimizeFloorRoute(artworks);
  }

  // Check if all artworks have coordinates
  const hasCoordinates = artworks.every(
    (a) => a.location.coordinates?.x !== undefined && a.location.coordinates?.y !== undefined
  );

  // If no coordinates, start with matched room then preserve order
  if (!hasCoordinates) {
    const remaining = artworks.filter(a => a.id !== startingArtwork!.id);
    return [startingArtwork, ...remaining];
  }

  // Greedy nearest-neighbor starting from user's location
  const optimized: Artwork[] = [];
  const remaining = artworks.filter(a => a.id !== startingArtwork!.id);

  let current = startingArtwork;
  optimized.push(current);

  // Find nearest neighbor for each step
  while (remaining.length > 0) {
    let nearestIndex = 0;
    let nearestDistance = Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const distance = calculateEuclideanDistance(current, remaining[i]);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestIndex = i;
      }
    }

    current = remaining.splice(nearestIndex, 1)[0];
    optimized.push(current);
  }

  return optimized;
}

/**
 * Calculates Euclidean distance between two artworks using their coordinates
 * Coordinates are in percentage (0-100), so distance is relative
 */
function calculateEuclideanDistance(a: Artwork, b: Artwork): number {
  const aCoords = a.location.coordinates;
  const bCoords = b.location.coordinates;

  if (!aCoords || !bCoords) {
    return Infinity;
  }

  const dx = aCoords.x - bCoords.x;
  const dy = aCoords.y - bCoords.y;

  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Calculates total estimated time for a tour route
 */
export function calculateTotalTime(route: ArtworkRoute[]): number {
  if (route.length === 0) {
    return 0;
  }

  return route[route.length - 1].estimatedCumulativeMinutes;
}

/**
 * Calculates remaining time based on visited artworks
 */
export function calculateRemainingTime(
  route: ArtworkRoute[],
  visitedArtworkIds: string[]
): number {
  const lastVisitedIndex = route.findIndex(
    (r) => !visitedArtworkIds.includes(r.artworkId)
  );

  if (lastVisitedIndex === -1) {
    return 0; // All artworks visited
  }

  if (lastVisitedIndex === 0) {
    return calculateTotalTime(route); // No artworks visited yet
  }

  const timeSpent = route[lastVisitedIndex - 1].estimatedCumulativeMinutes;
  const totalTime = calculateTotalTime(route);

  return totalTime - timeSpent;
}

/**
 * Formats minutes into human-readable time (e.g., "1h 25m")
 */
export function formatTime(minutes: number): string {
  if (minutes < 60) {
    return `${minutes}m`;
  }

  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (mins === 0) {
    return `${hours}h`;
  }

  return `${hours}h ${mins}m`;
}
