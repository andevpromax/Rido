import { create } from 'zustand';
import type { Location, RideType, PriceEstimate } from '../types';

interface LocationState {
  currentLocation: Location | null;
  pickupLocation: Location | null;
  destinationLocation: Location | null;
  selectedRideType: RideType;
  priceEstimate: PriceEstimate | null;
  
  setCurrentLocation: (location: Location) => void;
  setPickupLocation: (location: Location) => void;
  setDestinationLocation: (location: Location) => void;
  setSelectedRideType: (rideType: RideType) => void;
  setPriceEstimate: (estimate: PriceEstimate | null) => void;
  clearLocations: () => void;
}

export const useLocationStore = create<LocationState>((set) => ({
  currentLocation: null,
  pickupLocation: null,
  destinationLocation: null,
  selectedRideType: 'ECONOMY',
  priceEstimate: null,
  
  setCurrentLocation: (location) => set({ currentLocation: location }),
  setPickupLocation: (location) => set({ pickupLocation: location }),
  setDestinationLocation: (location) => set({ destinationLocation: location }),
  setSelectedRideType: (rideType) => set({ selectedRideType: rideType }),
  setPriceEstimate: (estimate) => set({ priceEstimate: estimate }),
  clearLocations: () => set({
    pickupLocation: null,
    destinationLocation: null,
    priceEstimate: null,
  }),
}));
