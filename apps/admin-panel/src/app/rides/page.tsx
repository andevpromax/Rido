'use client';

import React, { useEffect, useState } from 'react';
import { adminAPI } from '@/services/api';

interface Ride {
  id: string;
  rider: {
    name: string;
    phone: string;
  };
  driver: {
    name: string;
    phone: string;
    vehicle: {
      make: string;
      model: string;
      licensePlate: string;
    };
  } | null;
  status: string;
  pickupAddress: string;
  destinationAddress: string;
  estimatedPrice: number | null;
  finalPrice: number | null;
  createdAt: string;
  payment: {
    amount: number;
    status: string;
  } | null;
}

export default function RidesPage() {
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchRides();
  }, [filter, page]);

  const fetchRides = async () => {
    try {
      const params: any = { page, limit: 20 };
      if (filter) params.status = filter;
      
      const response = await adminAPI.getRides(params);
      setRides(response.data.data);
      setTotalPages(response.data.meta.totalPages);
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch rides:', error);
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      REQUESTED: 'bg-yellow-100 text-yellow-800',
      ACCEPTED: 'bg-blue-100 text-blue-800',
      DRIVER_ARRIVING: 'bg-blue-100 text-blue-800',
      ARRIVED: 'bg-purple-100 text-purple-800',
      IN_PROGRESS: 'bg-green-100 text-green-800',
      COMPLETED: 'bg-gray-100 text-gray-800',
      CANCELLED: 'bg-red-100 text-red-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading rides...</p>
        </div>
      </div>
    );
  }

  const activeRides = rides.filter((r) =>
    ['REQUESTED', 'ACCEPTED', 'DRIVER_ARRIVING', 'ARRIVED', 'IN_PROGRESS'].includes(r.status)
  ).length;
  const completedRides = rides.filter((r) => r.status === 'COMPLETED').length;
  const totalRevenue = rides
    .filter((r) => r.payment?.status === 'COMPLETED')
    .reduce((sum, r) => sum + (r.payment?.amount || 0), 0);

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Rides Management</h1>
        <p className="text-gray-600 mt-1">Monitor and manage all platform rides</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-gray-500 text-sm">Total Rides</p>
          <p className="text-3xl font-bold text-gray-900">{rides.length}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-gray-500 text-sm">Active Rides</p>
          <p className="text-3xl font-bold text-blue-600">{activeRides}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-gray-500 text-sm">Completed</p>
          <p className="text-3xl font-bold text-green-600">{completedRides}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-gray-500 text-sm">Total Revenue</p>
          <p className="text-3xl font-bold text-purple-600">${totalRevenue.toFixed(2)}</p>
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
          {['REQUESTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-lg font-medium transition ${
                filter === status
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {status.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Rides Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Ride Info
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Route
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Driver
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Price
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Time
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {rides.map((ride) => (
              <tr key={ride.id} className="hover:bg-gray-50">
                <td className="px-6 py-4">
                  <div>
                    <div className="text-sm font-medium text-gray-900">
                      ID: {ride.id.substring(0, 8)}...
                    </div>
                    <div className="text-sm text-gray-500">{ride.rider.name}</div>
                    <div className="text-xs text-gray-400">{ride.rider.phone}</div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm">
                    <div className="text-gray-900 font-medium">
                      📍 {ride.pickupAddress.substring(0, 30)}...
                    </div>
                    <div className="text-gray-500 mt-1">
                      🎯 {ride.destinationAddress.substring(0, 30)}...
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  {ride.driver ? (
                    <div className="text-sm">
                      <div className="text-gray-900 font-medium">{ride.driver.name}</div>
                      <div className="text-gray-500">
                        {ride.driver.vehicle.make} {ride.driver.vehicle.model}
                      </div>
                      <div className="text-xs text-gray-400">
                        {ride.driver.vehicle.licensePlate}
                      </div>
                    </div>
                  ) : (
                    <span className="text-gray-400 text-sm">Searching...</span>
                  )}
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                      ride.status
                    )}`}
                  >
                    {ride.status}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm">
                    <div className="font-semibold text-gray-900">
                      ${(ride.finalPrice || ride.estimatedPrice || 0).toFixed(2)}
                    </div>
                    {ride.payment && (
                      <div
                        className={`text-xs ${
                          ride.payment.status === 'COMPLETED'
                            ? 'text-green-600'
                            : 'text-yellow-600'
                        }`}
                      >
                        {ride.payment.status}
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">
                  {new Date(ride.createdAt).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="bg-gray-50 px-6 py-4 flex items-center justify-between border-t border-gray-200">
            <div className="text-sm text-gray-700">
              Page {page} of {totalPages}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
