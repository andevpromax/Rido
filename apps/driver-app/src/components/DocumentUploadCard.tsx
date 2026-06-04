import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';

interface DocumentUploadCardProps {
  title: string;
  type: string;
  status?: 'pending' | 'approved' | 'rejected' | 'not_uploaded';
  onPress: () => void;
  icon: string;
  rejectionReason?: string;
}

export const DocumentUploadCard: React.FC<DocumentUploadCardProps> = ({
  title,
  type,
  status = 'not_uploaded',
  onPress,
  icon,
  rejectionReason,
}) => {
  const getStatusColor = () => {
    switch (status) {
      case 'approved':
        return '#10b981';
      case 'pending':
        return '#f59e0b';
      case 'rejected':
        return '#ef4444';
      default:
        return '#9ca3af';
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'approved':
        return 'Approved ✓';
      case 'pending':
        return 'Pending Review';
      case 'rejected':
        return 'Rejected ✗';
      default:
        return 'Not Uploaded';
    }
  };

  return (
    <TouchableOpacity
      style={[styles.card, { borderLeftColor: getStatusColor(), borderLeftWidth: 4 }]}
      onPress={onPress}
      disabled={status === 'approved'}
    >
      <View style={styles.iconContainer}>
        <Text style={styles.icon}>{icon}</Text>
      </View>
      <View style={styles.content}>
        <Text style={styles.title}>{title}</Text>
        <Text style={[styles.status, { color: getStatusColor() }]}>{getStatusText()}</Text>
        {rejectionReason && status === 'rejected' && (
          <Text style={styles.rejectionReason}>{rejectionReason}</Text>
        )}
      </View>
      {status === 'pending' && (
        <ActivityIndicator color={getStatusColor()} />
      )}
      {(status === 'not_uploaded' || status === 'rejected') && (
        <Text style={styles.uploadButton}>Upload →</Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  icon: {
    fontSize: 24,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  status: {
    fontSize: 14,
    fontWeight: '500',
  },
  rejectionReason: {
    fontSize: 12,
    color: '#ef4444',
    marginTop: 4,
    fontStyle: 'italic',
  },
  uploadButton: {
    fontSize: 16,
    color: '#2563eb',
    fontWeight: '600',
  },
});
