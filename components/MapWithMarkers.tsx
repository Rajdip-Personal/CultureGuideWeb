import { View, StyleSheet } from 'react-native';
import { Artwork } from '../types';
import ZoomableMapWeb from './ZoomableMapWeb';
import ArtworkMapMarker from './ArtworkMapMarker';

interface MapMarker {
  artwork: Artwork;
  number: number;
  isVisited: boolean;
}

interface MapWithMarkersProps {
  imageSource: any;
  markers: MapMarker[];
  width: number;
  height: number;
}

/**
 * Museum map with numbered artwork markers overlayed
 * Wraps ZoomableMapWeb and renders ArtworkMapMarker for each marker
 */
export default function MapWithMarkers({
  imageSource,
  markers,
  width,
  height,
}: MapWithMarkersProps) {
  return (
    <ZoomableMapWeb imageSource={imageSource} width={width} height={height}>
      {/* Render all markers */}
      {markers.map((marker) => (
        <ArtworkMapMarker
          key={marker.artwork.id}
          artwork={marker.artwork}
          number={marker.number}
          isVisited={marker.isVisited}
        />
      ))}
    </ZoomableMapWeb>
  );
}

const styles = StyleSheet.create({
  // No additional styles needed - markers handle their own positioning
});
