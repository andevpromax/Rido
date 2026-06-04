import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = process.env.API_URL || 'http://localhost:3000';

const api = axios.create({
  baseURL: API_URL,
});

// Add token to requests
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('driver_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const documentsAPI = {
  uploadDocument: async (file: { uri: string; type: string; name: string }, documentType: string, expiryDate?: string) => {
    const formData = new FormData();
    formData.append('file', {
      uri: file.uri,
      type: file.type || 'image/jpeg',
      name: file.name || 'document.jpg',
    } as any);
    formData.append('type', documentType);
    if (expiryDate) {
      formData.append('expiryDate', expiryDate);
    }

    const response = await api.post('/drivers/documents', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  getDocuments: async () => {
    const response = await api.get('/drivers/documents');
    return response.data;
  },

  getDocument: async (documentId: string) => {
    const response = await api.get(`/drivers/documents/${documentId}`);
    return response.data;
  },

  getOnboardingStatus: async () => {
    const response = await api.get('/drivers/onboarding/status');
    return response.data;
  },
};
