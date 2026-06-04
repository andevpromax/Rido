'use client';

import React from 'react';

interface ChartData {
  name: string;
  revenue: number;
  rides: number;
}

interface RevenueChartProps {
  data: ChartData[];
}

export function RevenueChart({ data }: RevenueChartProps) {
  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue Overview</h3>
      <div className="h-64 flex items-end justify-between space-x-2">
        {data.map((item, index) => {
          const maxRevenue = Math.max(...data.map(d => d.revenue));
          const height = (item.revenue / maxRevenue) * 100;
          return (
            <div key={index} className="flex-1 flex flex-col items-center">
              <div
                className="w-full bg-blue-500 rounded-t transition-all hover:bg-blue-600"
                style={{ height: `${height}%` }}
                title={`$${item.revenue}`}
              ></div>
              <span className="text-xs text-gray-600 mt-2">{item.name}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function RidesChart({ data }: RevenueChartProps) {
  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Rides per Day</h3>
      <div className="h-64 flex items-end justify-between space-x-2">
        {data.map((item, index) => {
          const maxRides = Math.max(...data.map(d => d.rides));
          const height = (item.rides / maxRides) * 100;
          return (
            <div key={index} className="flex-1 flex flex-col items-center">
              <div
                className="w-full bg-green-500 rounded-t transition-all hover:bg-green-600"
                style={{ height: `${height}%` }}
                title={`${item.rides} rides`}
              ></div>
              <span className="text-xs text-gray-600 mt-2">{item.name}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
