import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { Button } from '../components/common/Button';
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES } from '../constants/theme';
import { useRideStore } from '../stores/rideStore';
import { ridesAPI } from '../services/api';
import { websocketService } from '../services/websocket';
import type { Ride, RideStatus } from '../types';

interface RideStatusScreenProps {
  rideId?: string;
  onBack: () => void;
}

const STATUS_LABELS: Record<RideStatus, string> = {
  REQUESTED: 'Searching for Driver',
  ACCEPTED: 'Driver Accepted',
  DRIVER_ARRIVING: 'Driver is on the way',
  ARRIVED: 'Driver has arrived',
  IN_PROGRESS: 'Trip in progress',
  COMPLETED: 'Trip completed',
  CANCELLED: 'Trip cancelled',
};

const STATUS_ICONS: Record<RideStatus, string> = {
  REQUESTED: '🔍',
  ACCEPTED: '✅',
  DRIVER_ARRIVING: '🚗',
  ARRIVED: '📍',
  IN_PROGRESS: '🛣️',
  COMPLETED: '🎉',
  CANCELLED: '❌',
};

export const RideStatusScreen: React.FC<RideStatusScreenProps> = ({ rideId, onBack }) => {
  const { activeRide, setActiveRide } = useRideStore();
  const [ride, setRide] = useState<Ride | null>(activeRide);
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [driverLocation, setDriverLocation] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    if (rideId && !ride) {
      fetchRide();
    }
  }, [rideId]);

  // Listen for real-time WebSocket updates
  useEffect(() => {
    const handleRideStatus = (data: { rideId: string; status: string; ride: Ride }) => {
      console.log('Ride status updated:', data);
      if (data.rideId === ride?.id) {
        setRide(data.ride);
        setActiveRide(data.ride);
        
        // Show alert for completed or cancelled rides
        if (data.status === 'COMPLETED') {
          Alert.alert('Trip Completed', 'You have arrived at your destination!');
        } else if (data.status === 'CANCELLED') {
          Alert.alert('Trip Cancelled', 'Your ride has been cancelled.');
          setTimeout(() => onBack(), 2000);
        }
      }
    };

    const handleDriverLocation = (data: { rideId: string; location: { lat: number; lng: number } }) => {
      if (data.rideId === ride?.id) {
        setDriverLocation(data.location);
      }
    };

    websocketService.on('ride:status', handleRideStatus);
    websocketService.on('driver:location', handleDriverLocation);

    return () => {
      websocketService.off('ride:status', handleRideStatus);
      websocketService.off('driver:location', handleDriverLocation);
    };
  }, [ride?.id]);

  const fetchRide = async () => {
    if (!rideId) return;
    
    try {
      setLoading(true);
      const response = await ridesAPI.getRide(rideId);
      setRide(response.data);
      setActiveRide(response.data);
    } catch (error) {
      console.error('Error fetching ride:', error);
      Alert.alert('Error', 'Failed to load ride details');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRide = async () => {
    if (!ride) return;

    Alert.alert(
      'Cancel Ride',
      'Are you sure you want to cancel this ride?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              setCancelling(true);
              await ridesAPI.cancelRide(ride.id, 'RIDER_CANCELLED');
              Alert.alert('Success', 'Ride cancelled successfully');
              setActiveRide(null);
              onBack();
            } catch (error: any) {
              console.error('Error cancelling ride:', error);
              Alert.alert(
                'Error',
                error.response?.data?.message || 'Failed to cancel ride'
              );
            } finally {
              setCancelling(false);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading ride details...</Text>
      </View>
    );
  }

  if (!ride) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>❌</Text>
        <Text style={styles.errorTitle}>Ride not found</Text>
        <Button title="Go Back" onPress={onBack} style={styles.errorButton} />
      </View>
    );
  }

  const canCancel = ['REQUESTED', 'ACCEPTED', 'DRIVER_ARRIVING'].includes(ride.status);

  return (
    <View style={styles.container}>
      <MapView
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={{
          latitude: ride.pickupLat,
          longitude: ride.pickupLng,
          latitudeDelta: 0.0922,
          longitudeDelta: 0.0421,
        }}
      >
        {/* Pickup Marker */}
        <Marker
          coordinate={{
            latitude: ride.pickupLat,
            longitude: ride.pickupLng,
          }}
          title="Pickup"
          pinColor={COLORS.primary}
        />

        {/* Destination Marker */}
        <Marker
          coordinate={{
            latitude: ride.destinationLat,
            longitude: ride.destinationLng,
          }}
          title="Destination"
          pinColor={COLORS.error}
        />

        {/* Driver Location Marker */}
        {driverLocation && (
          <Marker
            coordinate={{
              latitude: driverLocation.lat,
              longitude: driverLocation.lng,
            }}
            title="Driver"
            pinColor={COLORS.success}
          />
        )}

        {/* Route */}
        <Polyline
          coordinates={[
            { latitude: ride.pickupLat, longitude: ride.pickupLng },
            { latitude: ride.destinationLat, longitude: ride.destinationLng },
          ]}
          strokeColor={COLORS.primary}
          strokeWidth={3}
        />

        {/* Driver Marker (if available) */}
        {ride.driver?.currentLat && ride.driver?.currentLng && (
          <Marker
            coordinate={{
              latitude: ride.driver.currentLat,
              longitude: ride.driver.currentLng,
            }}
            title="Driver"
          >
            <View style={styles.driverMarker}>
              <Text style={styles.driverMarkerText}>🚗</Text>
            </View>
          </Marker>
        )}
      </MapView>

      <SafeAreaView style={styles.bottomSheet}>
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Status Card */}
          <View style={styles.statusCard}>
            <Text style={styles.statusIcon}>{STATUS_ICONS[ride.status]}</Text>
            <Text style={styles.statusTitle}>{STATUS_LABELS[ride.status]}</Text>
            {ride.status === 'REQUESTED' && (
              <Text style={styles.statusSubtitle}>
                We're finding the best driver for you...
              </Text>
            )}
          </View>

          {/* Driver Info (if assigned) */}
          {ride.driver && (
            <View style={styles.driverCard}>
              <View style={styles.driverAvatar}>
                <Text style={styles.driverAvatarText}>
                  {ride.driver.name.charAt(0)}
                </Text>
              </View>
              <View style={styles.driverInfo}>
                <Text style={styles.driverName}>{ride.driver.name}</Text>
                <Text style={styles.driverRating}>⭐ {ride.driver.averageRating.toFixed(1)}</Text>
                <Text style={styles.vehicleInfo}>
                  {ride.driver.vehicle.color} {ride.driver.vehicle.make}{' '}
                  {ride.driver.vehicle.model}
                </Text>
                <Text style={styles.licensePlate}>{ride.driver.vehicle.licensePlate}</Text>
              </View>
            </View>
          )}

          {/* Trip Details */}
          <View style={styles.detailsCard}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Pickup</Text>
              <Text style={styles.detailValue} numberOfLines={2}>
                {ride.pickupAddress}
              </Text>
            </View>
            <View style={styles.separator} />
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Destination</Text>
              <Text style={styles.detailValue} numberOfLines={2}>
                {ride.destinationAddress}
              </Text>
            </View>
            <View style={styles.separator} />
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Ride Type</Text>
              <Text style={styles.detailValue}>{ride.rideType}</Text>
            </View>
            <View style={styles.separator} />
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Estimated Fare</Text>
              <Text style={styles.detailPrice}>
                ${ride.estimatedPrice?.toFixed(2)}
              </Text>
            </View>
          </View>

          {/* Actions */}
          {canCancel && (
            <Button
              title="Cancel Ride"
              onPress={handleCancelRide}
              variant="outline"
              loading={cancelling}
              style={styles.cancelButton}
            />
          )}

          <Button
            title="Back to Home"
            onPress={onBack}
            variant="outline"
            style={styles.backButton}
          />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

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
    marginBottom: SPACING.lg,
  },
  errorButton: {
    minWidth: 200,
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
    maxHeight: '70%',
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  statusCard: {
    alignItems: 'center',
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  statusIcon: {
    fontSize: 48,
    marginBottom: SPACING.sm,
  },
  statusTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  statusSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  driverCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
  },
  driverAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  driverAvatarText: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    color: COLORS.white,
  },
  driverInfo: {
    flex: 1,
  },
  driverName: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  driverRating: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  vehicleInfo: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    marginTop: SPACING.xs,
  },
  licensePlate: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: 2,
  },
  detailsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  detailLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    flex: 1,
  },
  detailValue: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '500',
    color: COLORS.text,
    flex: 2,
    textAlign: 'right',
  },
  detailPrice: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.primary,
  },
  separator: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: SPACING.sm,
  },
  driverMarker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  driverMarkerText: {
    fontSize: 24,
  },
  cancelButton: {
    borderColor: COLORS.error,
    marginTop: SPACING.sm,
  },
  backButton: {
    marginTop: SPACING.sm,
    marginBottom: SPACING.md,
  },
});
