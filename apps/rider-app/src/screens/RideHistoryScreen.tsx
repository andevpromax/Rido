import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Button } from '../components/common/Button';
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES } from '../constants/theme';
import { ridesAPI } from '../services/api';
import type { Ride, RideStatus } from '../types';

interface RideHistoryScreenProps {
  onBack: () => void;
  onSelectRide: (ride: Ride) => void;
}

const STATUS_COLORS: Record<RideStatus, string> = {
  REQUESTED: COLORS.warning,
  ACCEPTED: COLORS.info,
  DRIVER_ARRIVING: COLORS.info,
  ARRIVED: COLORS.info,
  IN_PROGRESS: COLORS.primary,
  COMPLETED: COLORS.success,
  CANCELLED: COLORS.error,
};

export const RideHistoryScreen: React.FC<RideHistoryScreenProps> = ({
  onBack,
  onSelectRide,
}) => {
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    fetchRides();
  }, []);

  const fetchRides = async (pageNum: number = 1, refresh: boolean = false) => {
    try {
      if (refresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await ridesAPI.getRideHistory(pageNum, 20);
      const { rides: fetchedRides, pagination } = response.data;

      if (refresh) {
        setRides(fetchedRides);
      } else {
        setRides((prev) => (pageNum === 1 ? fetchedRides : [...prev, ...fetchedRides]));
      }

      setPage(pageNum);
      setHasMore(pagination.page < pagination.pages);
    } catch (error) {
      console.error('Error fetching ride history:', error);
      Alert.alert('Error', 'Failed to load ride history');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    fetchRides(1, true);
  };

  const handleLoadMore = () => {
    if (!loading && hasMore) {
      fetchRides(page + 1);
    }
  };

  const renderRideCard = ({ item }: { item: Ride }) => {
    const date = new Date(item.createdAt);
    const formattedDate = date.toLocaleDateString();
    const formattedTime = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    return (
      <TouchableOpacity
        style={styles.rideCard}
        onPress={() => onSelectRide(item)}
        activeOpacity={0.7}
      >
        <View style={styles.rideCardHeader}>
          <Text style={styles.rideDate}>{formattedDate}</Text>
          <Text style={styles.rideTime}>{formattedTime}</Text>
        </View>

        <View style={styles.rideCardBody}>
          <View style={styles.locationInfo}>
            <View style={styles.locationRow}>
              <View style={[styles.locationDot, { backgroundColor: COLORS.primary }]} />
              <Text style={styles.locationText} numberOfLines={1}>
                {item.pickupAddress}
              </Text>
            </View>
            <View style={styles.locationConnector} />
            <View style={styles.locationRow}>
              <View style={[styles.locationDot, { backgroundColor: COLORS.error }]} />
              <Text style={styles.locationText} numberOfLines={1}>
                {item.destinationAddress}
              </Text>
            </View>
          </View>

          <View style={styles.rideCardFooter}>
            <View style={styles.rideDetails}>
              <Text style={styles.rideType}>{item.rideType}</Text>
              {item.driver && (
                <Text style={styles.driverName}>Driver: {item.driver.name}</Text>
              )}
            </View>
            <View style={styles.rideRight}>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: STATUS_COLORS[item.status] + '20' },
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    { color: STATUS_COLORS[item.status] },
                  ]}
                >
                  {item.status}
                </Text>
              </View>
              <Text style={styles.ridePrice}>
                ${item.finalPrice?.toFixed(2) || item.estimatedPrice?.toFixed(2)}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmpty = () => {
    if (loading) return null;
    
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>🚗</Text>
        <Text style={styles.emptyTitle}>No rides yet</Text>
        <Text style={styles.emptyText}>
          Your ride history will appear here once you take your first trip
        </Text>
      </View>
    );
  };

  const renderFooter = () => {
    if (!loading || rides.length === 0) return null;
    
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={COLORS.primary} />
      </View>
    );
  };

  if (loading && rides.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading ride history...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Ride History</Text>
        <Button title="← Back" onPress={onBack} variant="outline" style={styles.backButton} />
      </View>

      <FlatList
        data={rides}
        renderItem={renderRideCard}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={renderFooter}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    color: COLORS.text,
  },
  backButton: {
    paddingHorizontal: SPACING.md,
    minWidth: 80,
  },
  listContent: {
    padding: SPACING.md,
    flexGrow: 1,
  },
  rideCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  rideCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  rideDate: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  rideTime: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  rideCardBody: {
    marginBottom: SPACING.sm,
  },
  locationInfo: {
    marginBottom: SPACING.md,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: SPACING.sm,
  },
  locationText: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
  },
  locationConnector: {
    width: 2,
    height: 16,
    backgroundColor: COLORS.border,
    marginLeft: 5,
    marginVertical: 2,
  },
  rideCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  rideDetails: {
    flex: 1,
  },
  rideType: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 4,
  },
  driverName: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  rideRight: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
    marginBottom: SPACING.xs,
  },
  statusText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  ridePrice: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.primary,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingTop: 100,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: SPACING.lg,
  },
  emptyTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  footerLoader: {
    paddingVertical: SPACING.lg,
    alignItems: 'center',
  },
});
