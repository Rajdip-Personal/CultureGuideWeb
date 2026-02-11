import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  TextInput,
  Modal,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, router } from 'expo-router';
import { useState } from 'react';
import { museeOrsayArtworks } from '../../../../../data/artworks/museeOrsay';
import ArtworkCard from '../../../../../components/ArtworkCard';
import { storageService } from '../../../../../services/storageService';
import { optimizeTourRoute, calculateTotalTime, formatTime } from '../../../../../utils/routeOptimizer';
import { Tour } from '../../../../../types';

const MAX_SELECTIONS = 10;

export default function TourBuilderScreen() {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [tourName, setTourName] = useState('');
  const [currentFloor, setCurrentFloor] = useState<string>('');
  const [currentRoom, setCurrentRoom] = useState<string>('');

  const handleArtworkToggle = (artworkId: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(artworkId)) {
        // Deselect
        return prev.filter((id) => id !== artworkId);
      } else {
        // Select (if under limit)
        if (prev.length >= MAX_SELECTIONS) {
          Alert.alert('Limit Reached', `You can select up to ${MAX_SELECTIONS} artworks per tour`);
          return prev;
        }
        return [...prev, artworkId];
      }
    });
  };

  const handlePreviewRoute = () => {
    if (selectedIds.length === 0) {
      Alert.alert('No Artworks Selected', 'Please select at least one artwork to preview the route');
      return;
    }
    setShowPreview(true);
  };

  const handleSaveTour = async () => {
    if (selectedIds.length === 0) {
      Alert.alert('No Artworks Selected', 'Please select at least one artwork for your tour');
      return;
    }

    if (!tourName.trim()) {
      Alert.alert('Tour Name Required', 'Please enter a name for your tour');
      return;
    }

    try {
      // Generate optimized route with user location if provided
      const optimizedRoute = optimizeTourRoute(museeOrsayArtworks, selectedIds, userLocation);

      const tour: Tour = {
        id: `tour-${Date.now()}`,
        name: tourName.trim(),
        museumId: 'musee-orsay',
        artworkIds: selectedIds,
        createdAt: Date.now(),
        optimizedRoute,
        visitedArtworks: [],
        isCompleted: false,
      };

      await storageService.saveTour(tour);

      Alert.alert('Success', 'Your tour has been saved!', [
        {
          text: 'View Tours',
          onPress: () => router.replace('/exhibits/modern-art-gallery/musee-orsay/tours' as any),
        },
        {
          text: 'Create Another',
          onPress: () => {
            setSelectedIds([]);
            setTourName('');
            setCurrentFloor('');
            setCurrentRoom('');
            setShowSaveModal(false);
          },
        },
      ]);
    } catch (error) {
      Alert.alert('Error', 'Failed to save tour. Please try again.');
    }
  };

  const renderArtworkCard = ({ item }: { item: typeof museeOrsayArtworks[0] }) => {
    const isSelected = selectedIds.includes(item.id);
    const isDisabled = !isSelected && selectedIds.length >= MAX_SELECTIONS;

    return (
      <View style={{ opacity: isDisabled ? 0.5 : 1 }}>
        <ArtworkCard
          artwork={item}
          showLocation={true}
          isSelected={isSelected}
          onPress={() => !isDisabled && handleArtworkToggle(item.id)}
        />
      </View>
    );
  };

  // Calculate estimated time with user location if provided
  const userLocation = currentFloor && currentRoom
    ? { floor: parseInt(currentFloor), room: currentRoom }
    : undefined;

  const optimizedRoute = selectedIds.length > 0
    ? optimizeTourRoute(museeOrsayArtworks, selectedIds, userLocation)
    : [];

  const estimatedTime = optimizedRoute.length > 0
    ? calculateTotalTime(optimizedRoute)
    : 0;

  // Floor colors for route list
  const getFloorColor = (floor: number) => {
    switch (floor) {
      case 5: return '#757575'; // Gray
      case 2: return '#2196F3'; // Blue
      case 0: return '#E57373'; // Red
      default: return '#999';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen
        options={{
          title: 'Build Your Tour',
          headerShown: true,
          headerBackTitle: 'Back',
        }}
      />

      {/* Header with selection count */}
      <View style={styles.header}>
        <Text style={styles.title}>Select Artworks</Text>
        <Text style={styles.selectionCounter}>
          {selectedIds.length}/{MAX_SELECTIONS} selected
        </Text>
        {selectedIds.length > 0 && (
          <Text style={styles.estimatedTime}>
            Estimated time: {formatTime(estimatedTime)}
          </Text>
        )}
      </View>

      {/* Current Location Section */}
      <View style={styles.locationSection}>
        <Text style={styles.locationTitle}>Where are you now? (Optional)</Text>
        <Text style={styles.locationSubtitle}>
          We'll optimize your route starting from your current location
        </Text>

        <View style={styles.locationInputs}>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Floor</Text>
            <TextInput
              style={styles.locationInput}
              placeholder="0, 2, or 5"
              placeholderTextColor="#999"
              value={currentFloor}
              onChangeText={setCurrentFloor}
              keyboardType="numeric"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Room</Text>
            <TextInput
              style={styles.locationInput}
              placeholder="e.g. Room 32"
              placeholderTextColor="#999"
              value={currentRoom}
              onChangeText={setCurrentRoom}
            />
          </View>
        </View>

        {userLocation && (
          <View style={styles.locationConfirmation}>
            <Text style={styles.locationConfirmationText}>
              ✓ Starting from Floor {userLocation.floor}, {userLocation.room}
            </Text>
          </View>
        )}
      </View>

      {/* Action buttons */}
      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={[styles.previewButton, selectedIds.length === 0 && styles.buttonDisabled]}
          onPress={handlePreviewRoute}
          disabled={selectedIds.length === 0}
        >
          <Text style={styles.previewButtonText}>Preview Route</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.saveButton, selectedIds.length === 0 && styles.buttonDisabled]}
          onPress={() => setShowSaveModal(true)}
          disabled={selectedIds.length === 0}
        >
          <Text style={styles.saveButtonText}>Save Tour</Text>
        </TouchableOpacity>
      </View>

      {/* Artwork list */}
      <FlatList
        data={museeOrsayArtworks}
        renderItem={renderArtworkCard}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
      />

      {/* Route Preview Modal */}
      <Modal
        visible={showPreview}
        animationType="slide"
        onRequestClose={() => setShowPreview(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Tour Route Preview</Text>
            <TouchableOpacity onPress={() => setShowPreview(false)}>
              <Text style={styles.closeButton}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.routeInfo}>
            <Text style={styles.routeInfoText}>
              {selectedIds.length} artworks • {formatTime(estimatedTime)}
            </Text>
            <Text style={styles.routeDescription}>
              Route optimized by floor, then distance
            </Text>
          </View>

          {/* Route List */}
          <ScrollView style={styles.routeListContainer}>
            {optimizedRoute.map((routeItem) => {
              const artwork = museeOrsayArtworks.find((a) => a.id === routeItem.artworkId)!;
              const floorColor = getFloorColor(routeItem.floor);

              return (
                <View key={routeItem.order} style={styles.routeListItem}>
                  {/* Step Number */}
                  <View style={styles.routeNumberBadge}>
                    <Text style={styles.routeNumberText}>{routeItem.order}</Text>
                  </View>

                  {/* Artwork Details */}
                  <View style={styles.routeArtworkDetails}>
                    <Text style={styles.routeArtworkTitle} numberOfLines={2}>
                      {artwork.title}
                    </Text>
                    <Text style={styles.routeArtistName}>{artwork.artist}</Text>

                    {/* Floor and Room */}
                    <View style={styles.routeLocationRow}>
                      <View style={[styles.routeFloorBadge, { backgroundColor: floorColor }]}>
                        <Text style={styles.routeFloorText}>Floor {routeItem.floor}</Text>
                      </View>
                      <Text style={styles.routeRoomText}>{artwork.location.room}</Text>
                    </View>

                    {/* Cumulative Time */}
                    <Text style={styles.routeTimeText}>
                      Arrive by: {formatTime(routeItem.estimatedCumulativeMinutes)}
                    </Text>
                  </View>
                </View>
              );
            })}

            {/* Route Summary */}
            <View style={styles.routeSummary}>
              <Text style={styles.routeSummaryTitle}>Route Summary</Text>
              <Text style={styles.routeSummaryText}>
                • Algorithm: Grouped by floor{userLocation ? ' from your location' : ' (low→high)'}, nearest-neighbor within floor
              </Text>
              {userLocation ? (
                <>
                  <Text style={styles.routeSummaryText}>
                    • Your location: Floor {userLocation.floor}, {userLocation.room}
                  </Text>
                  <Text style={styles.routeSummaryText}>
                    • Starting artwork: On Floor {optimizedRoute[0]?.floor}
                  </Text>
                </>
              ) : (
                <Text style={styles.routeSummaryText}>
                  • Starting point: Floor {optimizedRoute[0]?.floor} (default lowest floor)
                </Text>
              )}
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Save Tour Modal */}
      <Modal
        visible={showSaveModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowSaveModal(false)}
      >
        <View style={styles.saveModalOverlay}>
          <View style={styles.saveModalContent}>
            <Text style={styles.saveModalTitle}>Save Tour</Text>

            <TextInput
              style={styles.tourNameInput}
              placeholder="Enter tour name"
              value={tourName}
              onChangeText={setTourName}
              autoFocus={true}
            />

            <View style={styles.saveModalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setShowSaveModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.confirmButton} onPress={handleSaveTour}>
                <Text style={styles.confirmButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 24,
    fontWeight: '700' as any,
    marginBottom: 8,
  },
  selectionCounter: {
    fontSize: 18,
    color: '#007AFF',
    fontWeight: '600' as any,
  },
  estimatedTime: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  locationSection: {
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  locationTitle: {
    fontSize: 18,
    fontWeight: '600' as any,
    color: '#333',
    marginBottom: 5,
  },
  locationSubtitle: {
    fontSize: 13,
    color: '#666',
    marginBottom: 15,
  },
  locationInputs: {
    flexDirection: 'row',
    gap: 12,
  },
  inputGroup: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600' as any,
    color: '#333',
    marginBottom: 6,
  },
  locationInput: {
    backgroundColor: '#f5f5f5',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#333',
  },
  locationConfirmation: {
    backgroundColor: '#e8f5e9',
    padding: 12,
    borderRadius: 8,
    marginTop: 15,
  },
  locationConfirmationText: {
    fontSize: 14,
    color: '#2e7d32',
    fontWeight: '600' as any,
  },
  actionButtons: {
    flexDirection: 'row',
    padding: 15,
    gap: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  previewButton: {
    flex: 1,
    backgroundColor: '#fff',
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#007AFF',
    alignItems: 'center',
  },
  previewButtonText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600' as any,
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600' as any,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  listContent: {
    padding: 15,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700' as any,
  },
  closeButton: {
    fontSize: 28,
    color: '#666',
    paddingHorizontal: 10,
  },
  routeInfo: {
    backgroundColor: '#fff',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  routeInfoText: {
    fontSize: 18,
    fontWeight: '600' as any,
    color: '#007AFF',
    marginBottom: 5,
  },
  routeDescription: {
    fontSize: 14,
    color: '#666',
  },
  routeListContainer: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  routeListItem: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    marginHorizontal: 15,
    marginTop: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  routeNumberBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  routeNumberText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700' as any,
  },
  routeArtworkDetails: {
    flex: 1,
  },
  routeArtworkTitle: {
    fontSize: 17,
    fontWeight: '600' as any,
    color: '#333',
    marginBottom: 4,
  },
  routeArtistName: {
    fontSize: 15,
    color: '#666',
    marginBottom: 8,
  },
  routeLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  routeFloorBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 10,
  },
  routeFloorText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600' as any,
  },
  routeRoomText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500' as any,
  },
  routeTimeText: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  routeSummary: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    margin: 15,
    marginBottom: 30,
  },
  routeSummaryTitle: {
    fontSize: 18,
    fontWeight: '700' as any,
    color: '#333',
    marginBottom: 12,
  },
  routeSummaryText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 6,
    lineHeight: 20,
  },
  saveModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveModalContent: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 25,
    width: '85%',
    maxWidth: 400,
  },
  saveModalTitle: {
    fontSize: 22,
    fontWeight: '700' as any,
    marginBottom: 20,
    textAlign: 'center',
  },
  tourNameInput: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 15,
    fontSize: 16,
    marginBottom: 20,
  },
  saveModalButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600' as any,
    color: '#666',
  },
  confirmButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: '#007AFF',
    alignItems: 'center',
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '600' as any,
    color: '#fff',
  },
});
