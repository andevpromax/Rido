import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import * as ExpoLocation from 'expo-location';
import { useDriverStore } from '../stores/driverStore';
import { useRideStore } from '../stores/rideStore';
import { driverAPI } from '../services/api';
import { websocketService } from '../services/websocket';
import { RideRequestModal } from '../components/RideRequestModal';
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES } from '../constants/theme';
import type { Ride } from '../types';

interface DriverHomeScreenProps {
  onShowEarnings: () => void;
  onActiveRide: () => void;
}

export default function DriverHomeScreen({ onShowEarnings, onActiveRide }: DriverHomeScreenProps) {
  const { isOnline, setOnlineStatus, currentLocation, setCurrentLocation } = useDriverStore();
  const { pendingRequest, setPendingRequest, setActiveRide } = useRideStore();
  
  const [location, setLocation] = useState<{latitude: number; longitude: number} | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [acceptingRide, setAcceptingRide] = useState(false);
  const [rejectingRide, setRejectingRide] = useState(false);

  // WebSocket connection setup
  useEffect(() => {
    // For demo, use a mock token - in production this would come from auth
    const mockToken = 'demo-driver-token';
    
    if (!websocketService.isConnected()) {
      websocketService.connect(mockToken);
    }

    // Listen for ride requests
    const handleRideRequest = (data: { ride: Ride; expiresAt: string }) => {
      console.log('New ride request:', data);
      setPendingRequest(data.ride);
    };

    // Listen for ride cancellation
    const handleRideCancelled = (data: { rideId: string }) => {
      console.log('Ride cancelled:', data);
      if (pendingRequest?.id === data.rideId) {
        setPendingRequest(null);
        Alert.alert('Ride Cancelled', 'The rider has cancelled this ride request.');
      }
    };

    websocketService.on('ride:request', handleRideRequest);
    websocketService.on('ride:cancelled', handleRideCancelled);

    return () => {
      websocketService.off('ride:request', handleRideRequest);
      websocketService.off('ride:cancelled', handleRideCancelled);
    };
  }, []);

  useEffect(() => {
    getCurrentLocation();
    checkActiveRide();
  }, []);

  useEffect(() => {
    if (location && isOnline) {
      // Update location to backend via WebSocket periodically
      const interval = setInterval(() => {
        if (websocketService.isConnected()) {
          websocketService.updateLocation({
            lat: location.latitude,
            lng: location.longitude,
          });
        }
      }, 10000); // Every 10 seconds

      return () => clearInterval(interval);
    }
  }, [location, isOnline]);

  const getCurrentLocation = async () => {
    try {
      setLoading(true);
      setError(null);

      const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
      
      if (status !== 'granted') {
        setError('Location permission denied');
        setLoading(false);
        return;
      }

      const currentLocation = await ExpoLocation.getCurrentPositionAsync({
        accuracy: ExpoLocation.Accuracy.High,
      });

      const loc = {
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
      };

      setLocation(loc);
      setCurrentLocation(loc);
      setLoading(false);
    } catch (err) {
      setError('Failed to get location');
      setLoading(false);
      console.error('Location error:', err);
    }
  };

  const checkActiveRide = async () => {
    try {
      const response = await driverAPI.getActiveRide();
      if (response.data) {
        setActiveRide(response.data);
        onActiveRide();
      }
    } catch (error) {
      console.log('No active ride');
    }
  };

  const updateLocationToBackend = async () => {
    if (!location) return;
    
    try {
      await driverAPI.updateLocation(location.latitude, location.longitude);
    } catch (error) {
      console.error('Failed to update location:', error);
    }
  };

  const toggleOnlineStatus = async () => {
    if (!location) {
      Alert.alert('Error', 'Location not available. Please enable location services.');
      return;
    }

    try {
      setUpdatingStatus(true);
      const newStatus = !isOnline;
      
      // Use WebSocket to go online/offline
      if (newStatus) {
        websocketService.goOnline({
          lat: location.latitude,
          lng: location.longitude,
        });
      } else {
        websocketService.goOffline();
      }
      
      setOnlineStatus(newStatus);
    } catch (error: any) {
      console.error('Error updating status:', error);
      Alert.alert('Error', 'Failed to update status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAcceptRide = async () => {
    if (!pendingRequest) return;

    try {
      setAcceptingRide(true);
      
      // Use WebSocket to accept ride
      websocketService.acceptRide(pendingRequest.id);
      
      // Set the accepted ride as active
      setActiveRide(pendingRequest);
      setPendingRequest(null);
      
      Alert.alert('Success', 'Ride accepted!', [
        { text: 'OK', onPress: onActiveRide },
      ]);
    } catch (error: any) {
      console.error('Error accepting ride:', error);
      Alert.alert('Error', 'Failed to accept ride');
      setPendingRequest(null);
    } finally {
      setAcceptingRide(false);
    }
  };

  const handleRejectRide = async () => {
    if (!pendingRequest) return;

    try {
      setRejectingRide(true);
      
      // Use WebSocket to reject ride
      websocketService.rejectRide(pendingRequest.id, 'Driver declined');
      setPendingRequest(null);
    } catch (error) {
      console.error('Error rejecting ride:', error);
      setPendingRequest(null);
    } finally {
      setRejectingRide(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Getting your location...</Text>
      </View>
    );
  }

  if (error || !location) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>📍</Text>
        <Text style={styles.errorTitle}>Location Access Required</Text>
        <Text style={styles.errorMessage}>
          Please enable location services to accept rides.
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
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.0922,
          longitudeDelta: 0.0421,
        }}
        showsUserLocation
        showsMyLocationButton
      >
        <Marker
          coordinate={location}
          title="Your Location"
          description="You are here"
        />
      </MapView>

      <SafeAreaView style={styles.header}>
        <View style={styles.statusCard}>
          <View style={styles.statusRow}>
            <View>
              <Text style={styles.statusLabel}>Status</Text>
              <Text style={[styles.statusValue, isOnline && styles.onlineText]}>
                {isOnline ? '🟢 Online' : '⚫ Offline'}
              </Text>
            </View>
            <Switch
              value={isOnline}
              onValueChange={toggleOnlineStatus}
              disabled={updatingStatus}
              trackColor={{ false: '#CBD5E1', true: COLORS.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
          {isOnline && (
            <Text style={styles.statusMessage}>
              You're online and ready to accept rides!
            </Text>
          )}
          {!isOnline && (
            <Text style={styles.statusMessage}>
              Go online to start receiving ride requests
            </Text>
          )}
        </View>

        <TouchableOpacity style={styles.earningsButton} onPress={onShowEarnings}>
          <Text style={styles.earningsButtonText}>💰 View Earnings</Text>
        </TouchableOpacity>
      </SafeAreaView>

      {/* Ride Request Modal */}
      <RideRequestModal
        ride={pendingRequest}
        visible={!!pendingRequest}
        onAccept={handleAcceptRide}
        onReject={handleRejectRide}
        accepting={acceptingRide}
        rejecting={rejectingRide}
      />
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
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  statusCard: {
    backgroundColor: COLORS.white,
    margin: SPACING.md,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  statusLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  statusValue: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.text,
  },
  onlineText: {
    color: COLORS.primary,
  },
  statusMessage: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  earningsButton: {
    backgroundColor: COLORS.primary,
    margin: SPACING.md,
    marginTop: 0,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  earningsButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    color: COLORS.white,
  },
});
