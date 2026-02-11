import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { Svg, Rect, Line, Circle, G, Text as SvgText } from 'react-native-svg';

interface MapMarker {
  x: number; // 0-100 percentage
  y: number; // 0-100 percentage
  number: number;
  isVisited: boolean;
}

interface CustomMuseumMapProps {
  markers: MapMarker[];
  width?: number;
  height?: number;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function CustomMuseumMap({
  markers,
  width = SCREEN_WIDTH - 40,
  height = 800,
}: CustomMuseumMapProps) {
  // Floor configurations (each floor takes ~30% of height with gaps)
  const floors = [
    {
      id: 5,
      label: 'Floor 5 - Post-Impressionism',
      color: '#757575',
      yStart: 5,
      yEnd: 30,
      rooms: [
        { id: 'Room 32', x: 10, y: 10, w: 20, h: 15, label: '32' },
        { id: 'Room 33', x: 35, y: 10, w: 20, h: 15, label: '33' },
        { id: 'Room 34', x: 60, y: 10, w: 20, h: 15, label: '34' },
        { id: 'Room 35', x: 85, y: 10, w: 12, h: 15, label: '35' },
        { id: 'Room 36', x: 10, y: 15, w: 20, h: 10, label: '36' },
      ],
    },
    {
      id: 2,
      label: 'Floor 2 - Impressionism',
      color: '#2196F3',
      yStart: 38,
      yEnd: 63,
      rooms: [
        { id: 'Room 29', x: 10, y: 40, w: 20, h: 18, label: '29' },
        { id: 'Room 30', x: 35, y: 40, w: 20, h: 18, label: '30' },
        { id: 'Room 31', x: 60, y: 40, w: 20, h: 18, label: '31' },
        { id: 'Room 32B', x: 85, y: 40, w: 12, h: 18, label: '32' },
      ],
    },
    {
      id: 0,
      label: 'Floor 0 - Realism & Early Works',
      color: '#E57373',
      yStart: 71,
      yEnd: 96,
      rooms: [
        { id: 'Room 1', x: 10, y: 73, w: 18, h: 18, label: '1' },
        { id: 'Room 4', x: 32, y: 73, w: 18, h: 18, label: '4' },
        { id: 'Room 7', x: 54, y: 73, w: 18, h: 18, label: '7' },
        { id: 'Room 14', x: 76, y: 73, w: 20, h: 18, label: '14' },
      ],
    },
  ];

  return (
    <View style={[styles.container, { width, height }]}>
      <Svg width={width} height={height} viewBox="0 0 100 100">
        {/* Draw each floor */}
        {floors.map((floor) => (
          <G key={floor.id}>
            {/* Floor background */}
            <Rect
              x={5}
              y={floor.yStart}
              width={90}
              height={floor.yEnd - floor.yStart}
              fill={floor.color}
              opacity={0.2}
              stroke={floor.color}
              strokeWidth={0.3}
            />

            {/* Floor label */}
            <SvgText
              x={50}
              y={floor.yStart + 3}
              fill="#333"
              fontSize="2.5"
              fontWeight="bold"
              textAnchor="middle"
            >
              {floor.label}
            </SvgText>

            {/* Rooms */}
            {floor.rooms.map((room) => (
              <G key={room.id}>
                <Rect
                  x={room.x}
                  y={room.y}
                  width={room.w}
                  height={room.h}
                  fill="#fff"
                  stroke="#666"
                  strokeWidth={0.2}
                  opacity={0.8}
                />
                <SvgText
                  x={room.x + room.w / 2}
                  y={room.y + room.h / 2 + 1}
                  fill="#666"
                  fontSize="2"
                  textAnchor="middle"
                >
                  {room.label}
                </SvgText>
              </G>
            ))}
          </G>
        ))}

        {/* Draw markers */}
        {markers.map((marker) => {
          const markerColor = marker.isVisited ? '#4caf50' : '#007AFF';
          return (
            <G key={marker.number}>
              {/* Marker circle */}
              <Circle
                cx={marker.x}
                cy={marker.y}
                r={2.5}
                fill={markerColor}
                stroke="#fff"
                strokeWidth={0.3}
              />
              {/* Marker number */}
              <SvgText
                x={marker.x}
                y={marker.y + 1}
                fill="#fff"
                fontSize="2.5"
                fontWeight="bold"
                textAnchor="middle"
              >
                {marker.number}
              </SvgText>
              {/* Pointer */}
              <Line
                x1={marker.x}
                y1={marker.y + 2.5}
                x2={marker.x}
                y2={marker.y + 4}
                stroke={markerColor}
                strokeWidth={0.4}
              />
            </G>
          );
        })}
      </Svg>

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#007AFF' }]} />
          <Text style={styles.legendText}>Not Visited</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#4caf50' }]} />
          <Text style={styles.legendText}>Visited</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 10,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 10,
    gap: 20,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    fontSize: 12,
    color: '#666',
  },
});
