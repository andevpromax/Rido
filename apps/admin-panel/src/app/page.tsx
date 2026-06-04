'use client';

import React, { useEffect, useState } from 'react';
import { adminAPI } from '../services/api';

interface DashboardStats {
  totalRides: number;
  activeRides: number;
  totalDrivers: number;
  onlineDrivers: number;
  totalUsers: number;
  todayRides: number;
  todayRevenue: number;
  avgRating: number;
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalRides: 0,
    activeRides: 0,
    totalDrivers: 0,
    onlineDrivers: 0,
    totalUsers: 0,
    todayRides: 0,
    todayRevenue: 0,
    avgRating: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
    // Refresh stats every 30 seconds
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchStats = async () => {
    try {
      const response = await adminAPI.getDashboardStats();
      setStats(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard Overview</h1>
        <p className="text-gray-600 mt-1">Real-time platform metrics and insights</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Active Rides */}
        <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <p className="text-gray-500 text-sm font-medium mb-1">Active Rides</p>
              <h3 className="text-3xl font-bold text-gray-900">{stats.activeRides}</h3>
            </div>
            <div className="text-4xl">🚗</div>
          </div>
          <div className="mt-4 flex items-center">
            <span className="text-sm font-medium text-green-600">↑ 12%</span>
            <span className="text-gray-500 text-sm ml-2">vs last period</span>
          </div>
        </div>

        {/* Online Drivers */}
        <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <p className="text-gray-500 text-sm font-medium mb-1">Online Drivers</p>
              <h3 className="text-3xl font-bold text-gray-900">{stats.onlineDrivers}</h3>
              <p className="text-gray-400 text-xs mt-1">of {stats.totalDrivers} total</p>
            </div>
            <div className="text-4xl">👨‍✈️</div>
          </div>
        </div>

        {/* Today's Revenue */}
        <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <p className="text-gray-500 text-sm font-medium mb-1">Today's Revenue</p>
              <h3 className="text-3xl font-bold text-gray-900">${stats.todayRevenue.toLocaleString()}</h3>
            </div>
            <div className="text-4xl">💰</div>
          </div>
          <div className="mt-4 flex items-center">
            <span className="text-sm font-medium text-green-600">↑ 8.5%</span>
            <span className="text-gray-500 text-sm ml-2">vs last period</span>
          </div>
        </div>

        {/* Average Rating */}
        <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <p className="text-gray-500 text-sm font-medium mb-1">Average Rating</p>
              <h3 className="text-3xl font-bold text-gray-900">{stats.avgRating}</h3>
              <p className="text-gray-400 text-xs mt-1">Platform rating</p>
            </div>
            <div className="text-4xl">⭐</div>
          </div>
        </div>
      </div>

      {/* Platform Overview */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Platform Overview</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <p className="text-gray-600 text-sm">Total Rides</p>
            <p className="font-semibold text-2xl text-gray-900">{stats.totalRides.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-gray-600 text-sm">Total Users</p>
            <p className="font-semibold text-2xl text-gray-900">{stats.totalUsers.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-gray-600 text-sm">Total Drivers</p>
            <p className="font-semibold text-2xl text-gray-900">{stats.totalDrivers}</p>
          </div>
          <div>
            <p className="text-gray-600 text-sm">Driver Availability</p>
            <p className="font-semibold text-2xl text-green-600">
              {((stats.onlineDrivers / stats.totalDrivers) * 100).toFixed(1)}%
            </p>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-blue-50 rounded-lg p-6 border border-blue-200">
          <h4 className="font-semibold text-blue-900 mb-2">📊 View Analytics</h4>
          <p className="text-sm text-blue-700">Detailed platform insights and trends</p>
        </div>
        <div className="bg-green-50 rounded-lg p-6 border border-green-200">
          <h4 className="font-semibold text-green-900 mb-2">👨‍✈️ Manage Drivers</h4>
          <p className="text-sm text-green-700">Approve, monitor, and manage drivers</p>
        </div>
        <div className="bg-purple-50 rounded-lg p-6 border border-purple-200">
          <h4 className="font-semibold text-purple-900 mb-2">💳 Payment Reports</h4>
          <p className="text-sm text-purple-700">Transaction history and revenue</p>
        </div>
      </div>
    </div>
  );
}
