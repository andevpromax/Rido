import { useState, useEffect } from 'react';
import * as ExpoLocation from 'expo-location';
import type { Location } from '../types';

export const useLocation = () => {
  const [location, setLocation] = useState<Location | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getCurrentLocation();
  }, []);

  const getCurrentLocation = async () => {
    try {
      setLoading(true);
      setError(null);

      // Request permission
      const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
      
      if (status !== 'granted') {
        setError('Location permission denied');
        setLoading(false);
        return;
      }

      // Get current location
      const currentLocation = await ExpoLocation.getCurrentPositionAsync({
        accuracy: ExpoLocation.Accuracy.High,
      });

      const loc: Location = {
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
      };

      setLocation(loc);
      setLoading(false);
    } catch (err) {
      setError('Failed to get location');
      setLoading(false);
      console.error('Location error:', err);
    }
  };

  const refreshLocation = () => {
    getCurrentLocation();
  };

  return {
    location,
    loading,
    error,
    refreshLocation,
  };
};
