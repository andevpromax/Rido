import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import DriverHomeScreen from './src/screens/DriverHomeScreen';
import { ActiveRideScreen } from './src/screens/ActiveRideScreen';
import { EarningsScreen } from './src/screens/EarningsScreen';

type Screen = 'home' | 'active-ride' | 'earnings';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('home');

  const handleShowEarnings = () => {
    setCurrentScreen('earnings');
  };

  const handleActiveRide = () => {
    setCurrentScreen('active-ride');
  };

  const handleBackToHome = () => {
    setCurrentScreen('home');
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case 'active-ride':
        return <ActiveRideScreen onComplete={handleBackToHome} />;
      case 'earnings':
        return <EarningsScreen onBack={handleBackToHome} />;
      case 'home':
      default:
        return (
          <DriverHomeScreen
            onShowEarnings={handleShowEarnings}
            onActiveRide={handleActiveRide}
          />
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
