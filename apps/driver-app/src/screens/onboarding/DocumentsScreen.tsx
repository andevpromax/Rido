import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { DocumentUploadCard } from '../../components/DocumentUploadCard';
import { documentsAPI } from '../../services/documentsAPI';

interface Document {
  id: string;
  type: string;
  status: string;
  rejectionReason?: string;
}

export const DocumentsScreen = () => {
  const navigation = useNavigation();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [onboardingStatus, setOnboardingStatus] = useState<any>(null);

  const documentTypes = [
    { type: 'DRIVERS_LICENSE', title: "Driver's License", icon: '🪪', required: true },
    { type: 'VEHICLE_REGISTRATION', title: 'Vehicle Registration', icon: '📋', required: true },
    { type: 'INSURANCE', title: 'Insurance Certificate', icon: '🛡️', required: true },
    { type: 'VEHICLE_PHOTO_FRONT', title: 'Vehicle Photo (Front)', icon: '🚗', required: true },
    { type: 'VEHICLE_PHOTO_BACK', title: 'Vehicle Photo (Back)', icon: '🚙', required: false },
    { type: 'VEHICLE_PHOTO_INTERIOR', title: 'Vehicle Photo (Interior)', icon: '🪑', required: false },
    { type: 'PROFILE_PHOTO', title: 'Profile Photo', icon: '📸', required: true },
  ];

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const [docsResponse, statusResponse] = await Promise.all([
        documentsAPI.getDocuments(),
        documentsAPI.getOnboardingStatus(),
      ]);
      
      setDocuments(docsResponse.documents || []);
      setOnboardingStatus(statusResponse);
    } catch (error) {
      console.error('Failed to fetch documents:', error);
      Alert.alert('Error', 'Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  const getDocumentStatus = (type: string): 'pending' | 'approved' | 'rejected' | 'not_uploaded' => {
    const doc = documents.find((d) => d.type === type);
    if (!doc) return 'not_uploaded';
    return doc.status.toLowerCase() as any;
  };

  const getDocumentRejectionReason = (type: string): string | undefined => {
    const doc = documents.find((d) => d.type === type);
    return doc?.rejectionReason;
  };

  const handleDocumentPress = (type: string) => {
    navigation.navigate('DocumentCamera' as never, { documentType: type } as never);
  };

  const handleSubmit = async () => {
    if (onboardingStatus?.status === 'INCOMPLETE') {
      Alert.alert(
        'Missing Documents',
        'Please upload all required documents before submitting.',
      );
      return;
    }

    if (onboardingStatus?.status === 'PENDING_REVIEW') {
      Alert.alert(
        'Already Submitted',
        'Your documents are currently under review. You will be notified once approved.',
      );
      return;
    }

    navigation.navigate('WaitingApproval' as never);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>Loading documents...</Text>
      </View>
    );
  }

  const completedCount = documentTypes.filter(
    (dt) => getDocumentStatus(dt.type) === 'approved'
  ).length;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <Text style={styles.title}>Upload Documents</Text>
          <Text style={styles.subtitle}>
            {completedCount}/{documentTypes.filter(dt => dt.required).length} required documents completed
          </Text>
        </View>

        {onboardingStatus && (
          <View style={[
            styles.statusCard,
            { backgroundColor: onboardingStatus.status === 'APPROVED' ? '#d1fae5' : '#fef3c7' }
          ]}>
            <Text style={styles.statusTitle}>Status: {onboardingStatus.status}</Text>
            {onboardingStatus.status === 'PENDING_REVIEW' && (
              <Text style={styles.statusText}>Your documents are under review</Text>
            )}
            {onboardingStatus.status === 'REJECTED' && (
              <Text style={styles.statusText}>Some documents need attention</Text>
            )}
          </View>
        )}

        <View style={styles.documentsContainer}>
          {documentTypes.map((docType) => (
            <DocumentUploadCard
              key={docType.type}
              title={docType.title}
              type={docType.type}
              icon={docType.icon}
              status={getDocumentStatus(docType.type)}
              rejectionReason={getDocumentRejectionReason(docType.type)}
              onPress={() => handleDocumentPress(docType.type)}
            />
          ))}
        </View>

        <TouchableOpacity
          style={[
            styles.submitButton,
            (onboardingStatus?.status === 'INCOMPLETE' || onboardingStatus?.status === 'REJECTED') && styles.submitButtonDisabled
          ]}
          onPress={handleSubmit}
        >
          <Text style={styles.submitButtonText}>
            {onboardingStatus?.status === 'PENDING_REVIEW' ? 'View Status' : 'Submit for Review'}
          </Text>
        </TouchableOpacity>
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
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6b7280',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    padding: 24,
    paddingBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
  },
  statusCard: {
    marginHorizontal: 24,
    marginBottom: 24,
    padding: 16,
    borderRadius: 12,
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  statusText: {
    fontSize: 14,
    color: '#374151',
  },
  documentsContainer: {
    paddingHorizontal: 24,
  },
  submitButton: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    padding: 18,
    margin: 24,
    alignItems: 'center',
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  submitButtonDisabled: {
    backgroundColor: '#9ca3af',
    shadowColor: '#9ca3af',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
