import axios from 'axios';
import { getApiUrl } from '../constants/config';
import type { RideType, Ride, Driver, Vehicle, Earnings } from '../types';

const api = axios.create({
  baseURL: getApiUrl(),
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Function to set token
export const setApiToken = (token: string | null) => {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common['Authorization'];
  }
};

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data: {
    phone: string;
    name: string;
    email?: string;
    role: 'DRIVER';
  }) =>
    api.post('/auth/register', data),
  
  verifyOtp: (data: { phone: string; code: string }) =>
    api.post('/auth/verify-otp', data),
  
  getMe: () =>
    api.get('/auth/me'),
};

// Driver API
export const driverAPI = {
  getProfile: () =>
    api.get<Driver>('/drivers/profile'),
  
  updateProfile: (data: {
    name?: string;
    email?: string;
    photoUrl?: string;
  }) =>
    api.patch('/drivers/profile', data),
  
  updateVehicle: (data: {
    make?: string;
    model?: string;
    year?: number;
    color?: string;
    licensePlate?: string;
  }) =>
    api.patch<Vehicle>('/drivers/vehicle', data),
  
  updateStatus: (isOnline: boolean) =>
    api.patch('/drivers/status', { isOnline }),
  
  updateLocation: (lat: number, lng: number) =>
    api.patch('/drivers/location', { lat, lng }),
  
  acceptRide: (rideId: string) =>
    api.post<Ride>('/drivers/rides/accept', { rideId }),
  
  rejectRide: (rideId: string, reason?: string) =>
    api.post('/drivers/rides/reject', { rideId, reason }),
  
  updateRideStatus: (rideId: string, status: 'DRIVER_ARRIVING' | 'ARRIVED' | 'IN_PROGRESS' | 'COMPLETED', data?: {
    finalDistance?: number;
    finalDuration?: number;
    finalPrice?: number;
  }) =>
    api.patch<Ride>(`/drivers/rides/${rideId}/status`, { status, ...data }),
  
  getActiveRide: () =>
    api.get<Ride>('/drivers/rides/active'),
  
  getRideHistory: (page: number = 1, limit: number = 20) =>
    api.get('/drivers/rides/history', { params: { page, limit } }),
  
  getEarnings: (startDate?: string, endDate?: string) =>
    api.get<Earnings>('/drivers/earnings', { params: { startDate, endDate } }),
};

export default api;
