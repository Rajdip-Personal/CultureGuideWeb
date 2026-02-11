import React, { useState } from 'react';
import { View, Image, StyleSheet, Dimensions, ScrollView, TouchableOpacity, Text } from 'react-native';

interface ZoomableMapProps {
  imageSource: any;
  width?: number;
  height?: number;
  children?: React.ReactNode;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Map image aspect ratio (3508 x 5434 = portrait)
const MAP_ASPECT_RATIO = 3508 / 5434; // 0.645

export default function ZoomableMapWeb({
  imageSource,
  width = SCREEN_WIDTH,
  height = SCREEN_HEIGHT - 200,
  children
}: ZoomableMapProps) {
  const [scale, setScale] = useState(1);

  const zoomIn = () => {
    setScale(prev => Math.min(3, prev + 0.25));
  };

  const zoomOut = () => {
    setScale(prev => Math.max(0.5, prev - 0.25));
  };

  const resetZoom = () => {
    setScale(1);
  };

  // Calculate base dimensions to fit the container while maintaining aspect ratio
  let baseWidth = width;
  let baseHeight = baseWidth / MAP_ASPECT_RATIO;

  // If height exceeds container, scale to fit height
  if (baseHeight > height) {
    baseHeight = height;
    baseWidth = baseHeight * MAP_ASPECT_RATIO;
  }

  // Apply zoom scale to base dimensions
  const scaledWidth = baseWidth * scale;
  const scaledHeight = baseHeight * scale;

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal={true}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        style={[styles.scrollView, { width, height }]}
        contentContainerStyle={{
          width: Math.max(width, scaledWidth),
          height: Math.max(height, scaledHeight),
        }}
        bounces={false}
        scrollEnabled={true}
      >
        <ScrollView
          horizontal={false}
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          scrollEnabled={true}
          nestedScrollEnabled={true}
          contentContainerStyle={{
            width: Math.max(width, scaledWidth),
            height: Math.max(height, scaledHeight),
            alignItems: 'center',
            justifyContent: 'center',
          }}
          bounces={false}
        >
          <View style={[styles.mapContainer, { width: scaledWidth, height: scaledHeight }]}>
            <Image
              source={imageSource}
              style={{ width: scaledWidth, height: scaledHeight }}
              resizeMode="contain"
            />
            {/* Overlay children (markers) on top of the image */}
            {children && (
              <View style={[styles.markersContainer, { width: scaledWidth, height: scaledHeight }]}>
                {children}
              </View>
            )}
          </View>
        </ScrollView>
      </ScrollView>

      <View style={styles.controls}>
        <View style={styles.controlButtons}>
          <TouchableOpacity style={styles.zoomButton} onPress={zoomOut}>
            <Text style={styles.buttonText}>-</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.zoomButton} onPress={resetZoom}>
            <Text style={[styles.buttonText, styles.resetText]}>{Math.round(scale * 100)}%</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.zoomButton} onPress={zoomIn}>
            <Text style={styles.buttonText}>+</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollView: {
    backgroundColor: '#e0e0e0',
  },
  mapContainer: {
    position: 'relative' as any,
    backgroundColor: '#fff',
  },
  markersContainer: {
    position: 'absolute' as any,
    top: 0,
    left: 0,
    pointerEvents: 'none',
  },
  controls: {
    position: 'absolute' as any,
    bottom: 20,
    alignSelf: 'center',
  },
  controlButtons: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 25,
    padding: 5,
  },
  zoomButton: {
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 25,
    marginHorizontal: 5,
  },
  buttonText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  resetText: {
    fontSize: 14,
  },
});
