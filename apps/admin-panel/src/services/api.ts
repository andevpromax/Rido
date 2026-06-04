import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('admin_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

export const adminAPI = {
  // Auth
  login: (email: string, password: string) =>
    api.post('/admin/login', { email, password }),

  // Dashboard Stats
  getDashboardStats: () => api.get('/admin/dashboard/stats'),
  
  // Rides Management
  getRides: (params?: { page?: number; limit?: number; status?: string; startDate?: string; endDate?: string }) => 
    api.get('/admin/rides', { params }),
  getRideById: (id: string) => api.get(`/admin/rides/${id}`),
  
  // Drivers Management
  getDrivers: (params?: { page?: number; limit?: number; status?: string; search?: string }) =>
    api.get('/admin/drivers', { params }),
  getDriverById: (id: string) => api.get(`/admin/drivers/${id}`),
  updateDriverStatus: (id: string, status: string) =>
    api.put(`/admin/drivers/${id}/status`, { status }),
  
  // Users Management
  getUsers: (params?: { page?: number; limit?: number; search?: string }) =>
    api.get('/admin/users', { params }),
  
  // Analytics
  getAnalytics: (period?: string) =>
    api.get('/admin/analytics', { params: { period } }),

  // Pricing Rules
  getPricingRules: () => api.get('/admin/pricing-rules'),
  createPricingRule: (data: any) => api.post('/admin/pricing-rules', data),
  updatePricingRule: (id: string, data: any) =>
    api.put(`/admin/pricing-rules/${id}`, data),
  
  // Active Rides Map
  getActiveRidesMap: () => api.get('/admin/active-rides-map'),

  // Document Verification
  getDriverDocuments: (driverId: string) =>
    api.get(`/admin/drivers/${driverId}/documents`),
  verifyDocument: (documentId: string, status: string, rejectionReason?: string) =>
    api.put(`/admin/documents/${documentId}/verify`, { status, rejectionReason }),
  getPendingDocuments: () =>
    api.get('/admin/documents/pending'),
};

export default api;
