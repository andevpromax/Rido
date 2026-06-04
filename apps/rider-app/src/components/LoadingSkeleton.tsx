import React from 'react';
import { View, StyleSheet, Animated } from 'react-native';

export const LoadingSkeleton = () => {
  const opacity = React.useRef(new Animated.Value(0.3)).current;

  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <View style={styles.container}>
      {[1, 2, 3, 4, 5].map((item) => (
        <Animated.View key={item} style={[styles.card, { opacity }]}>
          <View style={styles.iconPlaceholder} />
          <View style={styles.content}>
            <View style={styles.titlePlaceholder} />
            <View style={styles.textPlaceholder} />
          </View>
        </Animated.View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  iconPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#e5e7eb',
    marginRight: 12,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  titlePlaceholder: {
    height: 16,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    marginBottom: 8,
    width: '70%',
  },
  textPlaceholder: {
    height: 12,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    width: '90%',
  },
});
