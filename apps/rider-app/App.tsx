import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import HomeScreen from './src/screens/HomeScreen';
import { RideStatusScreen } from './src/screens/RideStatusScreen';
import { RideHistoryScreen } from './src/screens/RideHistoryScreen';
import { useRideStore } from './src/stores/rideStore';
import { ridesAPI } from './src/services/api';
import { COLORS, SPACING, FONT_SIZES } from './src/constants/theme';
import type { Ride } from './src/types';

type Screen = 'home' | 'ride-status' | 'ride-history';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('home');
  const [selectedRide, setSelectedRide] = useState<Ride | null>(null);
  const { activeRide, setActiveRide } = useRideStore();

  // Check for active ride on app start
  useEffect(() => {
    checkActiveRide();
  }, []);

  const checkActiveRide = async () => {
    try {
      const response = await ridesAPI.getActiveRide();
      if (response.data) {
        setActiveRide(response.data);
        setSelectedRide(response.data);
        setCurrentScreen('ride-status');
      }
    } catch (error) {
      console.log('No active ride');
    }
  };

  const handleRideCreated = (ride: Ride) => {
    setSelectedRide(ride);
    setCurrentScreen('ride-status');
  };

  const handleBackToHome = () => {
    setCurrentScreen('home');
    setSelectedRide(null);
  };

  const handleShowHistory = () => {
    setCurrentScreen('ride-history');
  };

  const handleSelectRide = (ride: Ride) => {
    setSelectedRide(ride);
    setCurrentScreen('ride-status');
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case 'ride-status':
        return (
          <RideStatusScreen
            rideId={selectedRide?.id}
            onBack={handleBackToHome}
          />
        );
      case 'ride-history':
        return (
          <RideHistoryScreen
            onBack={handleBackToHome}
            onSelectRide={handleSelectRide}
          />
        );
      case 'home':
      default:
        return (
          <View style={styles.container}>
            <HomeScreen onRideCreated={handleRideCreated} />
            {/* Navigation Buttons */}
            <View style={styles.navButtons}>
              <TouchableOpacity
                style={styles.navButton}
                onPress={handleShowHistory}
              >
                <Text style={styles.navButtonText}>📋 History</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
    }
  };

  return (
    <>
      {renderScreen()}
      <StatusBar style="dark" />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  navButtons: {
    position: 'absolute',
    top: 60,
    right: SPACING.md,
    gap: SPACING.sm,
  },
  navButton: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 20,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  navButtonText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
});

