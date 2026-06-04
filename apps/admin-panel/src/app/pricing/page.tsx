'use client';

import React, { useEffect, useState } from 'react';
import { adminAPI } from '@/services/api';

interface PricingRule {
  id: string;
  name: string;
  rideType: string;
  baseFare: number;
  perKmRate: number;
  perMinuteRate: number;
  bookingFee: number;
  minimumFare: number;
  surgeMultiplier: number;
  isActive: boolean;
  createdAt: string;
}

export default function PricingPage() {
  const [pricingRules, setPricingRules] = useState<PricingRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingRule, setEditingRule] = useState<PricingRule | null>(null);

  useEffect(() => {
    fetchPricingRules();
  }, []);

  const fetchPricingRules = async () => {
    try {
      const response = await adminAPI.getPricingRules();
      setPricingRules(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch pricing rules:', error);
      setLoading(false);
    }
  };

  const handleEdit = (rule: PricingRule) => {
    setEditingRule(rule);
    setShowModal(true);
  };

  const handleCreateNew = () => {
    setEditingRule(null);
    setShowModal(true);
  };

  const getRideTypeColor = (type: string) => {
    switch (type) {
      case 'ECONOMY':
        return 'bg-blue-100 text-blue-800';
      case 'COMFORT':
        return 'bg-purple-100 text-purple-800';
      case 'XL':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading pricing rules...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Pricing Rules</h1>
          <p className="text-gray-600 mt-1">Manage platform pricing configuration</p>
        </div>
        <button
          onClick={handleCreateNew}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-semibold"
        >
          + Create New Rule
        </button>
      </div>

      {/* Pricing Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {pricingRules.map((rule) => (
          <div
            key={rule.id}
            className={`bg-white rounded-lg shadow-lg overflow-hidden border-t-4 ${
              rule.isActive ? 'border-green-500' : 'border-gray-300'
            }`}
          >
            {/* Header */}
            <div className="p-6 bg-gray-50 border-b border-gray-200">
              <div className="flex items-center justify-between mb-2">
                <span
                  className={`px-3 py-1 text-xs font-semibold rounded-full ${getRideTypeColor(
                    rule.rideType
                  )}`}
                >
                  {rule.rideType}
                </span>
                <span
                  className={`px-3 py-1 text-xs font-semibold rounded-full ${
                    rule.isActive
                      ? 'bg-green-100 text-green-800'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {rule.isActive ? '● Active' : '○ Inactive'}
                </span>
              </div>
              <h3 className="text-xl font-bold text-gray-900">{rule.name}</h3>
            </div>

            {/* Pricing Details */}
            <div className="p-6 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600 text-sm">Base Fare</span>
                <span className="font-semibold text-gray-900">${rule.baseFare.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 text-sm">Per Kilometer</span>
                <span className="font-semibold text-gray-900">${rule.perKmRate.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 text-sm">Per Minute</span>
                <span className="font-semibold text-gray-900">
                  ${rule.perMinuteRate.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 text-sm">Booking Fee</span>
                <span className="font-semibold text-gray-900">${rule.bookingFee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center pt-3 border-t border-gray-200">
                <span className="text-gray-600 text-sm">Minimum Fare</span>
                <span className="font-bold text-lg text-blue-600">
                  ${rule.minimumFare.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 text-sm">Surge Multiplier</span>
                <span
                  className={`font-semibold ${
                    rule.surgeMultiplier > 1 ? 'text-red-600' : 'text-gray-900'
                  }`}
                >
                  {rule.surgeMultiplier}x
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="p-4 bg-gray-50 border-t border-gray-200 flex gap-2">
              <button
                onClick={() => handleEdit(rule)}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium"
              >
                Edit
              </button>
              <button className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition font-medium">
                {rule.isActive ? 'Deactivate' : 'Activate'}
              </button>
            </div>

            {/* Footer */}
            <div className="px-6 py-3 bg-gray-50 text-xs text-gray-500">
              Created: {new Date(rule.createdAt).toLocaleDateString()}
            </div>
          </div>
        ))}
      </div>

      {/* Sample Calculation */}
      <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-blue-900 mb-4">
          💡 Sample Fare Calculation
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="bg-white rounded-lg p-4">
            <p className="text-gray-600 mb-2">10 km ride, 15 minutes</p>
            <p className="text-lg font-bold text-gray-900">
              ${pricingRules[0]
                ? (
                    pricingRules[0].baseFare +
                    pricingRules[0].perKmRate * 10 +
                    pricingRules[0].perMinuteRate * 15 +
                    pricingRules[0].bookingFee
                  ).toFixed(2)
                : '0.00'}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4">
            <p className="text-gray-600 mb-2">5 km ride, 8 minutes</p>
            <p className="text-lg font-bold text-gray-900">
              ${pricingRules[0]
                ? Math.max(
                    pricingRules[0].baseFare +
                      pricingRules[0].perKmRate * 5 +
                      pricingRules[0].perMinuteRate * 8 +
                      pricingRules[0].bookingFee,
                    pricingRules[0].minimumFare
                  ).toFixed(2)
                : '0.00'}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4">
            <p className="text-gray-600 mb-2">20 km ride, 30 minutes</p>
            <p className="text-lg font-bold text-gray-900">
              ${pricingRules[0]
                ? (
                    pricingRules[0].baseFare +
                    pricingRules[0].perKmRate * 20 +
                    pricingRules[0].perMinuteRate * 30 +
                    pricingRules[0].bookingFee
                  ).toFixed(2)
                : '0.00'}
            </p>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {pricingRules.length === 0 && (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">💰</div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No Pricing Rules Yet</h3>
          <p className="text-gray-600 mb-6">Create your first pricing rule to get started</p>
          <button
            onClick={handleCreateNew}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-semibold"
          >
            Create Pricing Rule
          </button>
        </div>
      )}
    </div>
  );
}
