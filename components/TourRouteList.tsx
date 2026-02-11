import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';

interface RouteItem {
  artwork: any;
  number: number;
}

interface TourRouteListProps {
  route: RouteItem[];
}

export default function TourRouteList({ route }: TourRouteListProps) {
  return (
    <ScrollView style={styles.container}>
      <View style={styles.listContainer}>
        {route.map((item, index) => {
          const isLastItem = index === route.length - 1;
          return (
            <View
              key={item.number}
              style={[styles.routeItem, isLastItem && styles.lastItem]}
            >
              {/* Step Number */}
              <View style={styles.numberContainer}>
                <Text style={styles.number}>{item.number}</Text>
              </View>

              {/* Artwork Details */}
              <View style={styles.detailsContainer}>
                <Text style={styles.title}>{item.artwork.title}</Text>
                <Text style={styles.artist}>{item.artwork.artist}</Text>
                <Text style={styles.location}>
                  Floor {item.artwork.location.floor} • {item.artwork.location.room}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  listContainer: {
    padding: 20,
  },
  routeItem: {
    flexDirection: 'row',
    paddingVertical: 15,
    paddingHorizontal: 10,
    marginBottom: 12,
    backgroundColor: '#f9f9f9',
    borderRadius: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  lastItem: {
    marginBottom: 0,
  },
  numberContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  number: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700' as any,
  },
  detailsContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '600' as any,
    color: '#333',
    marginBottom: 4,
  },
  artist: {
    fontSize: 15,
    color: '#666',
    marginBottom: 4,
  },
  location: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500' as any,
  },
});
