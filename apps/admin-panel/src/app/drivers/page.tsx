'use client';

import React, { useEffect, useState } from 'react';
import { adminAPI } from '@/services/api';

interface Driver {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: string;
  isOnline: boolean;
  averageRating: number;
  totalEarnings: number;
  vehicle?: {
    make: string;
    model: string;
    licensePlate: string;
  };
  _count: {
    rides: number;
  };
}

export default function DriversPage() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('');

  useEffect(() => {
    fetchDrivers();
  }, [filter]);

  const fetchDrivers = async () => {
    try {
      const params = filter ? { status: filter } : {};
      const response = await adminAPI.getDrivers(params);
      setDrivers(response.data.data);
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch drivers:', error);
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (id: string, status: string) => {
    try {
      await adminAPI.updateDriverStatus(id, status);
      fetchDrivers(); // Refresh list
    } catch (error) {
      console.error('Failed to update driver status:', error);
      alert('Failed to update driver status');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ONLINE':
        return 'bg-green-100 text-green-800';
      case 'OFFLINE':
        return 'bg-gray-100 text-gray-800';
      case 'BUSY':
        return 'bg-yellow-100 text-yellow-800';
      case 'PENDING_APPROVAL':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading drivers...</p>
        </div>
      </div>
    );
  }

  const onlineDrivers = drivers.filter((d) => d.isOnline).length;
  const pendingDrivers = drivers.filter((d) => d.status === 'PENDING_APPROVAL').length;
  const avgRating =
    drivers.reduce((sum, d) => sum + d.averageRating, 0) / drivers.length || 0;

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Drivers Management</h1>
        <p className="text-gray-600 mt-1">Manage and monitor all drivers</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-gray-500 text-sm">Total Drivers</p>
          <p className="text-3xl font-bold text-gray-900">{drivers.length}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-gray-500 text-sm">Online Now</p>
          <p className="text-3xl font-bold text-green-600">{onlineDrivers}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-gray-500 text-sm">Pending Approval</p>
          <p className="text-3xl font-bold text-blue-600">{pendingDrivers}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-gray-500 text-sm">Avg Rating</p>
          <p className="text-3xl font-bold text-yellow-600">{avgRating.toFixed(1)} ⭐</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex gap-2">
          <button
            onClick={() => setFilter('')}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              filter === ''
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setFilter('PENDING_APPROVAL')}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              filter === 'PENDING_APPROVAL'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Pending Approval
          </button>
          <button
            onClick={() => setFilter('ONLINE')}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              filter === 'ONLINE'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Online
          </button>
          <button
            onClick={() => setFilter('OFFLINE')}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              filter === 'OFFLINE'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Offline
          </button>
        </div>
      </div>

      {/* Drivers Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Driver
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Vehicle
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Rides
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Rating
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Earnings
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {drivers.map((driver) => (
              <tr key={driver.id} className="hover:bg-gray-50">
                <td className="px-6 py-4">
                  <div>
                    <div className="font-medium text-gray-900">{driver.name}</div>
                    <div className="text-sm text-gray-500">{driver.phone}</div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  {driver.vehicle ? (
                    <div className="text-sm">
                      <div className="font-medium text-gray-900">
                        {driver.vehicle.make} {driver.vehicle.model}
                      </div>
                      <div className="text-gray-500">{driver.vehicle.licensePlate}</div>
                    </div>
                  ) : (
                    <span className="text-gray-400 text-sm">No vehicle</span>
                  )}
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`px-2 py-1 text-xs font-semibold rounded-full ${
                      getStatusColor(driver.status)
                    }`}
                  >
                    {driver.status}
                  </span>
                  {driver.isOnline && (
                    <span className="ml-2 text-green-600 text-xs">● Online</span>
                  )}
                </td>
                <td className="px-6 py-4 text-sm text-gray-900">
                  {driver._count.rides}
                </td>
                <td className="px-6 py-4 text-sm">
                  <div className="flex items-center">
                    <span className="text-yellow-500 mr-1">⭐</span>
                    <span className="font-medium">{driver.averageRating.toFixed(1)}</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm font-medium text-gray-900">
                  ${driver.totalEarnings.toFixed(2)}
                </td>
                <td className="px-6 py-4 text-sm">
                  {driver.status === 'PENDING_APPROVAL' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleStatusUpdate(driver.id, 'OFFLINE')}
                        className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 transition"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleStatusUpdate(driver.id, 'PENDING_APPROVAL')}
                        className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 transition"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
