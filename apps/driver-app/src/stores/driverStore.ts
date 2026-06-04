import { create } from 'zustand';
import type { Driver } from '../types';

interface DriverState {
  driver: Driver | null;
  isOnline: boolean;
  currentLocation: { lat: number; lng: number } | null;
  
  setDriver: (driver: Driver) => void;
  setOnlineStatus: (isOnline: boolean) => void;
  setCurrentLocation: (location: { lat: number; lng: number }) => void;
  updateDriver: (updates: Partial<Driver>) => void;
  logout: () => void;
}

export const useDriverStore = create<DriverState>((set) => ({
  driver: null,
  isOnline: false,
  currentLocation: null,
  
  setDriver: (driver) => set({ driver, isOnline: driver.isOnline }),
  setOnlineStatus: (isOnline) => set({ isOnline }),
  setCurrentLocation: (location) => set({ currentLocation: location }),
  updateDriver: (updates) => set((state) => ({
    driver: state.driver ? { ...state.driver, ...updates } : null,
  })),
  logout: () => set({ driver: null, isOnline: false, currentLocation: null }),
}));
