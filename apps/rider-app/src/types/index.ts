export type RideType = 'ECONOMY' | 'COMFORT' | 'XL';

export type RideStatus =
  | 'REQUESTED'
  | 'ACCEPTED'
  | 'DRIVER_ARRIVING'
  | 'ARRIVED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export interface Location {
  latitude: number;
  longitude: number;
  address?: string;
}

export interface PriceEstimate {
  estimatedDistance: number;
  estimatedDuration: number;
  estimatedPrice: number;
  rideType: RideType;
  breakdown: {
    baseFare: number;
    distanceFare: number;
    durationFare: number;
    bookingFee: number;
    surgeFare: number;
    total: number;
  };
}

export interface Driver {
  id: string;
  name: string;
  photoUrl?: string;
  phone: string;
  averageRating: number;
  vehicle: {
    make: string;
    model: string;
    color: string;
    licensePlate: string;
  };
  currentLat?: number;
  currentLng?: number;
}

export interface Ride {
  id: string;
  status: RideStatus;
  rideType: RideType;
  pickupAddress: string;
  pickupLat: number;
  pickupLng: number;
  destinationAddress: string;
  destinationLat: number;
  destinationLng: number;
  driver?: Driver;
  estimatedPrice?: number;
  finalPrice?: number;
  createdAt: string;
  requestedAt?: string;
  acceptedAt?: string;
  startedAt?: string;
  completedAt?: string;
  cancelledAt?: string;
}

export interface User {
  id: string;
  phone: string;
  email?: string;
  name: string;
  photoUrl?: string;
  role: string;
}
