// You can get this from Expo Constants in production
export const API_URL = process.env.API_URL || 'http://localhost:3000/api';
export const WS_URL = process.env.WS_URL || 'ws://localhost:3000';
export const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY || '';

// For iOS simulator, use localhost
// For Android emulator, use 10.0.2.2
// For physical device, use your computer's IP address
export const getApiUrl = () => {
  return API_URL;
};
