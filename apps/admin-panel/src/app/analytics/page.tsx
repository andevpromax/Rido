'use client';

import React, { useEffect, useState } from 'react';
import { adminAPI } from '@/services/api';

interface AnalyticsData {
  ridesOverTime: any[];
  revenueOverTime: any[];
  topDrivers: any[];
  ridesByType: any[];
  ridesByStatus: any[];
  period: string;
}

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('7d');

  useEffect(() => {
    fetchAnalytics();
  }, [period]);

  const fetchAnalytics = async () => {
    try {
      const response = await adminAPI.getAnalytics(period);
      setAnalytics(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  const totalRevenue = analytics?.revenueOverTime.reduce(
    (sum: number, item: any) => sum + Number(item.revenue || 0),
    0
  ) || 0;

  const totalRides = analytics?.ridesOverTime.reduce(
    (sum: number, item: any) => sum + Number(item.count || 0),
    0
  ) || 0;

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Platform Analytics</h1>
          <p className="text-gray-600 mt-1">Performance metrics and insights</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setPeriod('1d')}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              period === '1d'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            24h
          </button>
          <button
            onClick={() => setPeriod('7d')}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              period === '7d'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            7 Days
          </button>
          <button
            onClick={() => setPeriod('30d')}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              period === '30d'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            30 Days
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-lg p-6 text-white">
          <p className="text-blue-100 text-sm font-medium">Total Rides</p>
          <p className="text-4xl font-bold mt-2">{totalRides}</p>
          <p className="text-blue-100 text-xs mt-2">in selected period</p>
        </div>
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-lg p-6 text-white">
          <p className="text-green-100 text-sm font-medium">Total Revenue</p>
          <p className="text-4xl font-bold mt-2">${totalRevenue.toFixed(2)}</p>
          <p className="text-green-100 text-xs mt-2">in selected period</p>
        </div>
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-lg p-6 text-white">
          <p className="text-purple-100 text-sm font-medium">Avg Revenue/Ride</p>
          <p className="text-4xl font-bold mt-2">
            ${totalRides > 0 ? (totalRevenue / totalRides).toFixed(2) : '0.00'}
          </p>
          <p className="text-purple-100 text-xs mt-2">per completed ride</p>
        </div>
        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg shadow-lg p-6 text-white">
          <p className="text-orange-100 text-sm font-medium">Top Drivers</p>
          <p className="text-4xl font-bold mt-2">{analytics?.topDrivers.length || 0}</p>
          <p className="text-orange-100 text-xs mt-2">active this period</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Rides by Type */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Rides by Type</h3>
          <div className="space-y-4">
            {analytics?.ridesByType.map((item: any) => {
              const total = analytics.ridesByType.reduce(
                (sum: number, i: any) => sum + i._count,
                0
              );
              const percentage = ((item._count / total) * 100).toFixed(1);
              
              return (
                <div key={item.rideType}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium text-gray-700">{item.rideType}</span>
                    <span className="text-gray-600">
                      {item._count} ({percentage}%)
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div
                      className={`h-2.5 rounded-full ${
                        item.rideType === 'ECONOMY'
                          ? 'bg-blue-600'
                          : item.rideType === 'COMFORT'
                          ? 'bg-purple-600'
                          : 'bg-green-600'
                      }`}
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Rides by Status */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Rides by Status</h3>
          <div className="space-y-4">
            {analytics?.ridesByStatus.map((item: any) => {
              const total = analytics.ridesByStatus.reduce(
                (sum: number, i: any) => sum + i._count,
                0
              );
              const percentage = ((item._count / total) * 100).toFixed(1);
              
              return (
                <div key={item.status}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium text-gray-700">{item.status}</span>
                    <span className="text-gray-600">
                      {item._count} ({percentage}%)
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div
                      className={`h-2.5 rounded-full ${
                        item.status === 'COMPLETED'
                          ? 'bg-green-600'
                          : item.status === 'CANCELLED'
                          ? 'bg-red-600'
                          : 'bg-yellow-600'
                      }`}
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Top Drivers Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Top Performing Drivers</h3>
        </div>
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Rank
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Driver
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Total Rides
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Total Earnings
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Avg Rating
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {analytics?.topDrivers.map((driver: any, index: number) => (
              <tr key={driver.id} className="hover:bg-gray-50">
                <td className="px-6 py-4">
                  <span
                    className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-bold text-sm ${
                      index === 0
                        ? 'bg-yellow-100 text-yellow-800'
                        : index === 1
                        ? 'bg-gray-100 text-gray-800'
                        : index === 2
                        ? 'bg-orange-100 text-orange-800'
                        : 'bg-blue-50 text-blue-600'
                    }`}
                  >
                    {index + 1}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="font-medium text-gray-900">{driver.name}</div>
                  <div className="text-sm text-gray-500">ID: {driver.id.substring(0, 8)}...</div>
                </td>
                <td className="px-6 py-4 text-sm text-gray-900 font-semibold">
                  {driver.total_rides}
                </td>
                <td className="px-6 py-4 text-sm font-semibold text-green-600">
                  ${Number(driver.total_earnings || 0).toFixed(2)}
                </td>
                <td className="px-6 py-4 text-sm">
                  <div className="flex items-center">
                    <span className="text-yellow-500 mr-1">⭐</span>
                    <span className="font-medium">
                      {Number(driver.avg_rating || 0).toFixed(1)}
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
