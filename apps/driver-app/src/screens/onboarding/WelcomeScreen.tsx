import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, SafeAreaView } from 'react-native';
import { useNavigation } from '@react-navigation/native';

export const WelcomeScreen = () => {
  const navigation = useNavigation();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.emoji}>🚗</Text>
        <Text style={styles.title}>Welcome to RideLink Driver!</Text>
        <Text style={styles.subtitle}>
          Let's get you set up to start earning
        </Text>

        <View style={styles.stepsContainer}>
          <View style={styles.step}>
            <Text style={styles.stepEmoji}>📝</Text>
            <Text style={styles.stepText}>Complete your profile</Text>
          </View>
          <View style={styles.step}>
            <Text style={styles.stepEmoji}>🚙</Text>
            <Text style={styles.stepText}>Add vehicle details</Text>
          </View>
          <View style={styles.step}>
            <Text style={styles.stepEmoji}>📄</Text>
            <Text style={styles.stepText}>Upload documents</Text>
          </View>
          <View style={styles.step}>
            <Text style={styles.stepEmoji}>✅</Text>
            <Text style={styles.stepText}>Get approved & start driving</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate('PersonalInfo' as never)}
        >
          <Text style={styles.buttonText}>Get Started</Text>
        </TouchableOpacity>

        <Text style={styles.footer}>
          Takes about 10 minutes to complete
        </Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 80,
    textAlign: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 48,
  },
  stepsContainer: {
    marginBottom: 48,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    backgroundColor: '#f9fafb',
    padding: 16,
    borderRadius: 12,
  },
  stepEmoji: {
    fontSize: 28,
    marginRight: 16,
  },
  stepText: {
    fontSize: 16,
    color: '#374151',
    flex: 1,
  },
  button: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  footer: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 16,
  },
});
