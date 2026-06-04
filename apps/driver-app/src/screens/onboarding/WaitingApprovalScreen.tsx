import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { documentsAPI } from '../../services/documentsAPI';

export const WaitingApprovalScreen = () => {
  const navigation = useNavigation();
  const [status, setStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 30000); // Poll every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchStatus = async () => {
    try {
      const response = await documentsAPI.getOnboardingStatus();
      setStatus(response);
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch status:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  const isApproved = status?.status === 'APPROVED';
  const isPending = status?.status === 'PENDING_REVIEW';
  const hasRejections = status?.documents?.rejected > 0;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>
            {isApproved ? '🎉' : isPending ? '⏳' : '📋'}
          </Text>
        </View>

        <Text style={styles.title}>
          {isApproved
            ? 'Congratulations!'
            : isPending
            ? 'Under Review'
            : 'Action Required'}
        </Text>

        <Text style={styles.subtitle}>
          {isApproved
            ? "You're all set to start driving!"
            : isPending
            ? 'Your documents are being reviewed'
            : 'Please complete your application'}
        </Text>

        {status && (
          <View style={styles.statusContainer}>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Total Documents:</Text>
              <Text style={styles.statusValue}>{status.documents.total}</Text>
            </View>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Approved:</Text>
              <Text style={[styles.statusValue, { color: '#10b981' }]}>
                {status.documents.approved}
              </Text>
            </View>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Pending:</Text>
              <Text style={[styles.statusValue, { color: '#f59e0b' }]}>
                {status.documents.pending}
              </Text>
            </View>
            {hasRejections && (
              <View style={styles.statusRow}>
                <Text style={styles.statusLabel}>Rejected:</Text>
                <Text style={[styles.statusValue, { color: '#ef4444' }]}>
                  {status.documents.rejected}
                </Text>
              </View>
            )}
          </View>
        )}

        {isPending && (
          <View style={styles.infoBox}>
            <Text style={styles.infoText}>
              ⏰ Reviews typically take 24-48 hours. You'll be notified once approved.
            </Text>
          </View>
        )}

        {hasRejections && (
          <View style={[styles.infoBox, { backgroundColor: '#fee2e2' }]}>
            <Text style={[styles.infoText, { color: '#991b1b' }]}>
              ⚠️ Some documents were rejected. Please re-upload them.
            </Text>
          </View>
        )}

        {isApproved && (
          <View style={[styles.infoBox, { backgroundColor: '#d1fae5' }]}>
            <Text style={[styles.infoText, { color: '#065f46' }]}>
              ✅ You can now start accepting rides and earning money!
            </Text>
          </View>
        )}

        <View style={styles.actions}>
          {!isApproved && (
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => navigation.navigate('Documents' as never)}
            >
              <Text style={styles.primaryButtonText}>
                {hasRejections ? 'Fix Documents' : 'View Documents'}
              </Text>
            </TouchableOpacity>
          )}

          {isApproved && (
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => navigation.navigate('Home' as never)}
            >
              <Text style={styles.primaryButtonText}>Start Driving</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={fetchStatus}
          >
            <Text style={styles.secondaryButtonText}>Refresh Status</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    padding: 24,
    alignItems: 'center',
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  icon: {
    fontSize: 64,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    color: '#6b7280',
    marginBottom: 32,
    textAlign: 'center',
  },
  statusContainer: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  statusLabel: {
    fontSize: 16,
    color: '#6b7280',
  },
  statusValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  infoBox: {
    width: '100%',
    backgroundColor: '#dbeafe',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  infoText: {
    fontSize: 14,
    color: '#1e40af',
    lineHeight: 20,
  },
  actions: {
    width: '100%',
  },
  primaryButton: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  secondaryButton: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e5e7eb',
  },
  secondaryButtonText: {
    color: '#374151',
    fontSize: 16,
    fontWeight: '600',
  },
});
