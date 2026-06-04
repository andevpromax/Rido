import axios from 'axios';
import { getApiUrl } from '../constants/config';
import type { PriceEstimate, RideType } from '../types';

const api = axios.create({
  baseURL: getApiUrl(),
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Function to set token (called from auth store)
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
      // TODO: Handle unauthorized - logout user
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data: { phone: string; name: string; role: string; email?: string }) =>
    api.post('/auth/register', data),
  
  verifyOtp: (data: { phone: string; otp: string }) =>
    api.post('/auth/verify-otp', data),
  
  resendOtp: (data: { phone: string }) =>
    api.post('/auth/resend-otp', data),
  
  getMe: () =>
    api.get('/auth/me'),
};

export const pricingAPI = {
  estimatePrice: (data: {
    pickupLat: number;
    pickupLng: number;
    destinationLat: number;
    destinationLng: number;
    rideType: RideType;
  }): Promise<{ data: PriceEstimate }> =>
    api.post('/pricing/estimate', data),
};

export const ridesAPI = {
  createRide: (data: {
    pickupAddress: string;
    pickupLat: number;
    pickupLng: number;
    destinationAddress: string;
    destinationLat: number;
    destinationLng: number;
    rideType: RideType;
  }) =>
    api.post('/rides', data),
  
  getActiveRide: () =>
    api.get('/rides/active'),
  
  getRide: (id: string) =>
    api.get(`/rides/${id}`),
  
  cancelRide: (id: string, reason?: string) =>
    api.patch(`/rides/${id}/cancel`, { reason }),
  
  getRideHistory: (page: number = 1, limit: number = 20, status?: string) =>
    api.get('/rides/history', { params: { page, limit, status } }),
};

export default api;
