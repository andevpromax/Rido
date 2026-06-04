import { create } from 'zustand';
import type { Ride } from '../types';

interface RideState {
  activeRide: Ride | null;
  rideHistory: Ride[];
  pendingRequest: Ride | null;
  
  setActiveRide: (ride: Ride | null) => void;
  setPendingRequest: (ride: Ride | null) => void;
  setRideHistory: (rides: Ride[]) => void;
  clearActiveRide: () => void;
  clearPendingRequest: () => void;
}

export const useRideStore = create<RideState>((set) => ({
  activeRide: null,
  rideHistory: [],
  pendingRequest: null,
  
  setActiveRide: (ride) => set({ activeRide: ride }),
  setPendingRequest: (ride) => set({ pendingRequest: ride }),
  setRideHistory: (rides) => set({ rideHistory: rides }),
  clearActiveRide: () => set({ activeRide: null }),
  clearPendingRequest: () => set({ pendingRequest: null }),
}));
