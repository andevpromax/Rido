import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  Modal,
} from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useLocation } from '../hooks/useLocation';
import { useLocationStore } from '../stores/locationStore';
import { useRideStore } from '../stores/rideStore';
import { useAuthStore } from '../stores/authStore';
import { pricingAPI, ridesAPI } from '../services/api';
import { websocketService } from '../services/websocket';
import { Button } from '../components/common/Button';
import { RideTypeSelector } from '../components/ride/RideTypeSelector';
import { PriceEstimateCard } from '../components/ride/PriceEstimateCard';
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES } from '../constants/theme';
import type { Location, PriceEstimate, Ride } from '../types';

interface HomeScreenProps {
  onRideCreated?: (ride: Ride) => void;
}

export default function HomeScreen({ onRideCreated }: HomeScreenProps) {
  const { location: currentLoc, loading: locationLoading, error: locationError } = useLocation();
  
  const {
    currentLocation,
    pickupLocation,
    destinationLocation,
    selectedRideType,
    priceEstimate,
    setCurrentLocation,
    setPickupLocation,
    setDestinationLocation,
    setSelectedRideType,
    setPriceEstimate,
  } = useLocationStore();

  const { setActiveRide } = useRideStore();

  const [showRideOptions, setShowRideOptions] = useState(false);
  const [loadingEstimate, setLoadingEstimate] = useState(false);
  const [creatingRide, setCreatingRide] = useState(false);

  // WebSocket connection setup
  useEffect(() => {
    // For demo, use a mock token - in production this would come from auth
    const mockToken = 'demo-rider-token';
    
    if (!websocketService.isConnected()) {
      websocketService.connect(mockToken);
    }

    // Listen for ride accepted
    const handleRideAccepted = (data: { ride: Ride; driver: any }) => {
      console.log('Ride accepted by driver:', data);
      setActiveRide(data.ride);
      if (onRideCreated) {
        onRideCreated(data.ride);
      }
    };

    // Listen for no drivers available
    const handleNoDrivers = (data: { message: string }) => {
      Alert.alert('No Drivers Available', data.message);
      setCreatingRide(false);
    };

    websocketService.on('ride:accepted', handleRideAccepted);
    websocketService.on('ride:no_drivers', handleNoDrivers);

    return () => {
      websocketService.off('ride:accepted', handleRideAccepted);
      websocketService.off('ride:no_drivers', handleNoDrivers);
    };
  }, []);

  // Update current location when it's fetched
  useEffect(() => {
    if (currentLoc) {
      setCurrentLocation(currentLoc);
      // Set pickup to current location by default
      if (!pickupLocation) {
        setPickupLocation(currentLoc);
      }
    }
  }, [currentLoc]);

  // Fetch price estimate when both locations and ride type are selected
  useEffect(() => {
    if (pickupLocation && destinationLocation) {
      fetchPriceEstimate();
    }
  }, [pickupLocation, destinationLocation, selectedRideType]);

  const fetchPriceEstimate = async () => {
    if (!pickupLocation || !destinationLocation) return;

    try {
      setLoadingEstimate(true);
      const response = await pricingAPI.estimatePrice({
        pickupLat: pickupLocation.latitude,
        pickupLng: pickupLocation.longitude,
        destinationLat: destinationLocation.latitude,
        destinationLng: destinationLocation.longitude,
        rideType: selectedRideType,
      });

      setPriceEstimate(response.data);
    } catch (error) {
      console.error('Error fetching price estimate:', error);
      Alert.alert('Error', 'Failed to estimate price. Please try again.');
    } finally {
      setLoadingEstimate(false);
    }
  };

  const handleRequestRide = async () => {
    if (!pickupLocation || !destinationLocation || !priceEstimate) {
      Alert.alert('Error', 'Please select pickup and destination locations');
      return;
    }

    try {
      setCreatingRide(true);
      
      // Use WebSocket to request ride
      websocketService.requestRide({
        pickupLat: pickupLocation.latitude,
        pickupLng: pickupLocation.longitude,
        destinationLat: destinationLocation.latitude,
        destinationLng: destinationLocation.longitude,
        rideType: selectedRideType,
      });

      // Show loading state - the response will come via WebSocket event 'ride:accepted'
      Alert.alert(
        'Finding Driver',
        'Searching for nearby drivers...',
        [{ text: 'OK' }]
      );
    } catch (error: any) {
      console.error('Error requesting ride:', error);
      Alert.alert('Error', 'Failed to request ride. Please try again.');
      setCreatingRide(false);
    }
  };

  const handleSetDestination = () => {
    // Mock destination for demo (Times Square, NY)
    const mockDestination: Location = {
      latitude: 40.7580,
      longitude: -73.9855,
      address: 'Times Square, New York, NY',
    };
    setDestinationLocation(mockDestination);
    setShowRideOptions(true);
  };

  if (locationLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Getting your location...</Text>
      </View>
    );
  }

  if (locationError || !currentLocation) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>📍</Text>
        <Text style={styles.errorTitle}>Location Access Required</Text>
        <Text style={styles.errorMessage}>
          Please enable location services to use this app.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={{
          latitude: currentLocation.latitude,
          longitude: currentLocation.longitude,
          latitudeDelta: 0.0922,
          longitudeDelta: 0.0421,
        }}
        showsUserLocation
        showsMyLocationButton
      >
        {/* Pickup Marker */}
        {pickupLocation && (
          <Marker
            coordinate={{
              latitude: pickupLocation.latitude,
              longitude: pickupLocation.longitude,
            }}
            title="Pickup Location"
            pinColor={COLORS.primary}
          />
        )}

        {/* Destination Marker */}
        {destinationLocation && (
          <Marker
            coordinate={{
              latitude: destinationLocation.latitude,
              longitude: destinationLocation.longitude,
            }}
            title="Destination"
            pinColor={COLORS.error}
          />
        )}

        {/* Route Polyline (simple straight line for demo) */}
        {pickupLocation && destinationLocation && (
          <Polyline
            coordinates={[
              {
                latitude: pickupLocation.latitude,
                longitude: pickupLocation.longitude,
              },
              {
                latitude: destinationLocation.latitude,
                longitude: destinationLocation.longitude,
              },
            ]}
            strokeColor={COLORS.primary}
            strokeWidth={3}
          />
        )}
      </MapView>

      {/* Bottom Sheet */}
      <SafeAreaView style={styles.bottomSheet}>
        {!showRideOptions ? (
          <View style={styles.searchContainer}>
            <TouchableOpacity style={styles.searchInput} disabled>
              <Text style={styles.searchIcon}>📍</Text>
              <Text style={styles.searchText}>
                {pickupLocation?.address || 'Current Location'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.searchInput, styles.destinationInput]}
              onPress={handleSetDestination}
            >
              <Text style={styles.searchIcon}>🎯</Text>
              <Text style={[styles.searchText, !destinationLocation && styles.placeholderText]}>
                {destinationLocation?.address || 'Where to?'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : ( || creatingRide}
              loading={creatingRidideOptionsContainer} showsVerticalScrollIndicator={false}>
            <Text style={styles.sectionTitle}>Select Ride Type</Text>
            
            <RideTypeSelector
              selectedType={selectedRideType}
              onSelect={setSelectedRideType}
              prices={
                priceEstimate
                  ? {
                      [selectedRideType]: priceEstimate.estimatedPrice,
                    }
                  : undefined
              }
            />

            {loadingEstimate && (
              <View style={styles.estimateLoading}>
                <ActivityIndicator size="small" color={COLORS.primary} />
                <Text style={styles.estimateLoadingText}>Calculating price...</Text>
              </View>
            )}

            {priceEstimate && !loadingEstimate && (
              <View style={styles.estimateContainer}>
                <PriceEstimateCard estimate={priceEstimate} />
              </View>
            )}

            <Button
              title="Request Ride"
              onPress={handleRequestRide}
              disabled={!priceEstimate || loadingEstimate}
              loading={loadingEstimate}
              style={styles.requestButton}
            />

            <Button
              title="Change Destination"
              onPress={() => setShowRideOptions(false)}
              variant="outline"
              style={styles.changeButton}
            />
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
    backgroundColor: COLORS.background,
  },
  errorText: {
    fontSize: 64,
    marginBottom: SPACING.lg,
  },
  errorTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  errorMessage: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  bottomSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.white,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
    maxHeight: '70%',
  },
  searchContainer: {
    gap: SPACING.sm,
  },
  searchInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  destinationInput: {
    borderColor: COLORS.primary,
  },
  searchIcon: {
    fontSize: 20,
    marginRight: SPACING.sm,
  },
  searchText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    flex: 1,
  },
  placeholderText: {
    color: COLORS.textSecondary,
  },
  rideOptionsContainer: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  estimateLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  estimateLoadingText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  estimateContainer: {
    marginTop: SPACING.md,
  },
  requestButton: {
    marginTop: SPACING.lg,
  },
  changeButton: {
    marginTop: SPACING.sm,
    marginBottom: SPACING.md,
  },
});
