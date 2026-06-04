import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useRideStore } from '../stores/rideStore';
import { driverAPI } from '../services/api';
import { websocketService } from '../services/websocket';
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES } from '../constants/theme';
import type { Ride } from '../types';

interface ActiveRideScreenProps {
  onComplete: () => void;
}

const STATUS_ACTIONS = {
  ACCEPTED: { next: 'DRIVER_ARRIVING', label: 'Start Driving to Pickup', icon: '🚗' },
  DRIVER_ARRIVING: { next: 'ARRIVED', label: 'I've Arrived at Pickup', icon: '📍' },
  ARRIVED: { next: 'IN_PROGRESS', label: 'Start Trip', icon: '▶️' },
  IN_PROGRESS: { next: 'COMPLETED', label: 'Complete Trip', icon: '🏁' },
};

export const ActiveRideScreen: React.FC<ActiveRideScreenProps> = ({ onComplete }) => {
  const { activeRide, setActiveRide } = useRideStore();
  const [updating, setUpdating] = useState(false);

  if (!activeRide) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>🚗</Text>
        <Text style={styles.emptyTitle}>No Active Ride</Text>
        <Text style={styles.emptyText}>You don't have an active ride at the moment</Text>
      </View>
    );
  }

  const handleStatusUpdate = async () => {
    const action = STATUS_ACTIONS[activeRide.status as keyof typeof STATUS_ACTIONS];
    if (!action) return;

    try {
      setUpdating(true);
      
      // Use WebSocket to update ride status
      websocketService.updateRideStatus(activeRide.id, action.next);
      
      // Also update via REST API to get the updated ride data
      let finalData = {};
      
      // If completing, add final pricing (for now, use estimated)
      if (action.next === 'COMPLETED') {
        finalData = {
          finalDistance: activeRide.estimatedDistance,
          finalDuration: activeRide.estimatedDuration,
          finalPrice: activeRide.estimatedPrice,
        };
      }

      const response = await driverAPI.updateRideStatus(
        activeRide.id,
        action.next as any,
        finalData
      );
      
      setActiveRide(response.data);
      
      if (action.next === 'COMPLETED') {
        Alert.alert('Success', 'Trip completed successfully!', [
          { text: 'OK', onPress: onComplete },
        ]);
      }
    } catch (error: any) {
      console.error('Error updating ride status:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to update ride status');
    } finally {
      setUpdating(false);
    }
  };

  const getStatusMessage = () => {
    switch (activeRide.status) {
      case 'ACCEPTED':
        return 'Drive to pickup location';
      case 'DRIVER_ARRIVING':
        return 'On your way to pickup';
      case 'ARRIVED':
        return 'Waiting for rider';
      case 'IN_PROGRESS':
        return 'Trip in progress';
      default:
        return 'Active ride';
    }
  };

  const action = STATUS_ACTIONS[activeRide.status as keyof typeof STATUS_ACTIONS];

  return (
    <View style={styles.container}>
      <MapView
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={{
          latitude: activeRide.pickupLat,
          longitude: activeRide.pickupLng,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
      >
        {/* Pickup Marker */}
        <Marker
          coordinate={{
            latitude: activeRide.pickupLat,
            longitude: activeRide.pickupLng,
          }}
          title="Pickup"
          pinColor={COLORS.primary}
        />

        {/* Destination Marker */}
        <Marker
          coordinate={{
            latitude: activeRide.destinationLat,
            longitude: activeRide.destinationLng,
          }}
          title="Destination"
          pinColor={COLORS.error}
        />

        {/* Route */}
        <Polyline
          coordinates={[
            { latitude: activeRide.pickupLat, longitude: activeRide.pickupLng },
            { latitude: activeRide.destinationLat, longitude: activeRide.destinationLng },
          ]}
          strokeColor={COLORS.primary}
          strokeWidth={3}
        />
      </MapView>

      <SafeAreaView style={styles.bottomSheet}>
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Status Card */}
          <View style={styles.statusCard}>
            <Text style={styles.statusTitle}>{getStatusMessage()}</Text>
            <View style={[styles.statusBadge, { backgroundColor: COLORS.primary + '20' }]}>
              <Text style={[styles.statusText, { color: COLORS.primary }]}>
                {activeRide.status.replace('_', ' ')}
              </Text>
            </View>
          </View>

          {/* Rider Info */}
          <View style={styles.riderCard}>
            <View style={styles.riderAvatar}>
              <Text style={styles.riderAvatarText}>
                {activeRide.rider.name.charAt(0)}
              </Text>
            </View>
            <View style={styles.riderInfo}>
              <Text style={styles.riderName}>{activeRide.rider.name}</Text>
              <Text style={styles.riderPhone}>{activeRide.rider.phone}</Text>
            </View>
            <TouchableOpacity style={styles.callButton}>
              <Text style={styles.callButtonText}>📞</Text>
            </TouchableOpacity>
          </View>

          {/* Trip Details */}
          <View style={styles.detailsCard}>
            <View style={styles.locationRow}>
              <View style={[styles.locationDot, { backgroundColor: COLORS.primary }]} />
              <View style={styles.locationTextContainer}>
                <Text style={styles.locationLabel}>Pickup</Text>
                <Text style={styles.locationText} numberOfLines={2}>
                  {activeRide.pickupAddress}
                </Text>
              </View>
            </View>
            
            <View style={styles.locationConnector} />
            
            <View style={styles.locationRow}>
              <View style={[styles.locationDot, { backgroundColor: COLORS.error }]} />
              <View style={styles.locationTextContainer}>
                <Text style={styles.locationLabel}>Destination</Text>
                <Text style={styles.locationText} numberOfLines={2}>
                  {activeRide.destinationAddress}
                </Text>
              </View>
            </View>

            <View style={styles.separator} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Ride Type</Text>
              <Text style={styles.detailValue}>{activeRide.rideType}</Text>
            </View>
            
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Distance</Text>
              <Text style={styles.detailValue}>
                {activeRide.estimatedDistance?.toFixed(1)} km
              </Text>
            </View>
            
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Estimated Fare</Text>
              <Text style={styles.fareValue}>
                ${activeRide.estimatedPrice?.toFixed(2)}
              </Text>
            </View>
          </View>

          {/* Action Button */}
          {action && (
            <TouchableOpacity
              style={[styles.actionButton, updating && styles.actionButtonDisabled]}
              onPress={handleStatusUpdate}
              disabled={updating}
            >
              {updating ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
                  <Text style={styles.actionButtonIcon}>{action.icon}</Text>
                  <Text style={styles.actionButtonText}>{action.label}</Text>
                </>
              )}
            </TouchableOpacity>
          )}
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
    backgroundColor: COLORS.background,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: SPACING.lg,
  },
  emptyTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  emptyText: {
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
    maxHeight: '70%',
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  statusCard: {
    alignItems: 'center',
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  statusTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  statusBadge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.lg,
  },
  statusText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  riderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
  },
  riderAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  riderAvatarText: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    color: COLORS.white,
  },
  riderInfo: {
    flex: 1,
  },
  riderName: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  riderPhone: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  callButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  callButtonText: {
    fontSize: 20,
  },
  detailsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  locationDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 4,
    marginRight: SPACING.sm,
  },
  locationTextContainer: {
    flex: 1,
  },
  locationLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  locationText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    fontWeight: '500',
  },
  locationConnector: {
    width: 2,
    height: 16,
    backgroundColor: COLORS.border,
    marginLeft: 5,
    marginVertical: 4,
  },
  separator: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: SPACING.md,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  detailLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  detailValue: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  fareValue: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.primary,
  },
  actionButton: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    marginTop: SPACING.sm,
    marginBottom: SPACING.md,
  },
  actionButtonDisabled: {
    opacity: 0.6,
  },
  actionButtonIcon: {
    fontSize: 24,
    marginRight: SPACING.sm,
  },
  actionButtonText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.white,
  },
});
