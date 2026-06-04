'use client';

import { create } from 'zustand';

interface DashboardStats {
  totalRides: number;
  activeRides: number;
  totalDrivers: number;
  onlineDrivers: number;
  totalUsers: number;
  todayRevenue: number;
  avgRating: number;
}

interface DashboardStore {
  stats: DashboardStats | null;
  setStats: (stats: DashboardStats) => void;
  updateStats: (partial: Partial<DashboardStats>) => void;
}

export const useDashboardStore = create<DashboardStore>((set) => ({
  stats: null,
  setStats: (stats) => set({ stats }),
  updateStats: (partial) => set((state) => ({
    stats: state.stats ? { ...state.stats, ...partial } : null,
  })),
}));
