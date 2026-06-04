import Constants from 'expo-constants';

export const getApiUrl = (): string => {
  // Get from environment variables if available
  const apiUrl = Constants.expoConfig?.extra?.apiUrl || process.env.EXPO_PUBLIC_API_URL;
  
  if (apiUrl) {
    return apiUrl;
  }

  // Default to localhost for development
  return __DEV__
    ? 'http://localhost:3000/api'
    : 'https://api.ridelink.com/api'; // Replace with your production API URL
};
