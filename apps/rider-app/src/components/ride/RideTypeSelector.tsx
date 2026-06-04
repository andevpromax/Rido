import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES } from '../../constants/theme';
import type { RideType } from '../../types';

interface RideTypeSelectorProps {
  selectedType: RideType;
  onSelect: (type: RideType) => void;
  prices?: {
    ECONOMY?: number;
    COMFORT?: number;
    XL?: number;
  };
}

const RIDE_TYPES: Array<{ type: RideType; label: string; capacity: string; icon: string }> = [
  { type: 'ECONOMY', label: 'Economy', capacity: '4 seats', icon: '🚗' },
  { type: 'COMFORT', label: 'Comfort', capacity: '4 seats', icon: '🚙' },
  { type: 'XL', label: 'XL', capacity: '6 seats', icon: '🚐' },
];

export const RideTypeSelector: React.FC<RideTypeSelectorProps> = ({
  selectedType,
  onSelect,
  prices,
}) => {
  return (
    <View style={styles.container}>
      {RIDE_TYPES.map((rideType) => {
        const isSelected = selectedType === rideType.type;
        const price = prices?.[rideType.type];

        return (
          <TouchableOpacity
            key={rideType.type}
            style={[styles.option, isSelected && styles.selectedOption]}
            onPress={() => onSelect(rideType.type)}
            activeOpacity={0.7}
          >
            <View style={styles.optionContent}>
              <Text style={styles.icon}>{rideType.icon}</Text>
              <View style={styles.info}>
                <Text style={[styles.label, isSelected && styles.selectedLabel]}>
                  {rideType.label}
                </Text>
                <Text style={styles.capacity}>{rideType.capacity}</Text>
              </View>
              {price && (
                <Text style={[styles.price, isSelected && styles.selectedPrice]}>
                  ${price.toFixed(2)}
                </Text>
              )}
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: SPACING.sm,
  },
  option: {
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
  },
  selectedOption: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '10',
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  icon: {
    fontSize: 32,
  },
  info: {
    flex: 1,
  },
  label: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 2,
  },
  selectedLabel: {
    color: COLORS.primary,
  },
  capacity: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  price: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.text,
  },
  selectedPrice: {
    color: COLORS.primary,
  },
});
