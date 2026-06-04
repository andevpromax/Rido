import { create } from 'zustand';
import type { Ride } from '../types';

interface RideState {
  activeRide: Ride | null;
  rideHistory: Ride[];
  isLoadingActiveRide: boolean;
  
  setActiveRide: (ride: Ride | null) => void;
  setRideHistory: (rides: Ride[]) => void;
  setLoadingActiveRide: (loading: boolean) => void;
  clearActiveRide: () => void;
}

export const useRideStore = create<RideState>((set) => ({
  activeRide: null,
  rideHistory: [],
  isLoadingActiveRide: false,
  
  setActiveRide: (ride) => set({ activeRide: ride }),
  setRideHistory: (rides) => set({ rideHistory: rides }),
  setLoadingActiveRide: (loading) => set({ isLoadingActiveRide: loading }),
  clearActiveRide: () => set({ activeRide: null }),
}));
