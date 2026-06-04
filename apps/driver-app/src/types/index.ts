export type RideType = 'ECONOMY' | 'COMFORT' | 'XL';

export type RideStatus =
  | 'REQUESTED'
  | 'ACCEPTED'
  | 'DRIVER_ARRIVING'
  | 'ARRIVED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export type DriverStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'ONLINE' | 'OFFLINE' | 'SUSPENDED';

export interface Location {
  latitude: number;
  longitude: number;
  address?: string;
}

export interface Rider {
  id: string;
  name: string;
  photoUrl?: string;
  phone: string;
}

export interface Vehicle {
  id: string;
  make: string;
  model: string;
  year: number;
  color: string;
  licensePlate: string;
}

export interface Driver {
  id: string;
  phone: string;
  email?: string;
  name: string;
  photoUrl?: string;
  status: DriverStatus;
  isOnline: boolean;
  averageRating: number;
  totalRides: number;
  vehicle?: Vehicle;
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
  rider: Rider;
  estimatedPrice?: number;
  finalPrice?: number;
  estimatedDistance?: number;
  estimatedDuration?: number;
  createdAt: string;
  requestedAt?: string;
  acceptedAt?: string;
  startedAt?: string;
  completedAt?: string;
  cancelledAt?: string;
}

export interface Earnings {
  totalEarnings: number;
  ridesCount: number;
  rides: Array<{
    id: string;
    finalPrice?: number;
    estimatedPrice?: number;
    completedAt?: string;
  }>;
}
