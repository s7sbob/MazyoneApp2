import React from 'react';
import {
  View,
  ActivityIndicator,
  StyleSheet,
  Text,
  Dimensions,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { COLORS } from '../../utils/theme/colors';

const { width } = Dimensions.get('window');

interface LoadingSpinnerProps {
  size?: 'small' | 'large' | number;
  color?: string;
  text?: string;
  overlay?: boolean;
  fullScreen?: boolean;
  backgroundColor?: string;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'large',
  color = COLORS.primary,
  text,
  overlay = false,
  fullScreen = false,
  backgroundColor,
  style,
  textStyle,
}) => {
  const containerStyle = [
    fullScreen ? styles.fullScreenContainer : styles.container,
    overlay && styles.overlay,
    backgroundColor && { backgroundColor },
    style,
  ];

  const spinnerSize = typeof size === 'number' ? size : size === 'large' ? 40 : 20;

  return (
    <View style={containerStyle}>
      <View style={styles.content}>
        {/* Spinner Container */}
        <View style={styles.spinnerContainer}>
          <ActivityIndicator
            size={size}
            color={color}
            style={styles.spinner}
          />

          {/* Custom Spinner Animation */}
          <View style={[
            styles.customSpinner,
            {
              width: spinnerSize + 10,
              height: spinnerSize + 10,
              borderColor: `${color}30`,
              borderTopColor: color,
            }
          ]} />
        </View>

        {/* Loading Text */}
        {text && (
          <Text style={[styles.text, { color }, textStyle]}>
            {text}
          </Text>
        )}

        {/* Loading Dots Animation */}
        <View style={styles.dotsContainer}>
          <View style={[styles.dot, styles.dot1, { backgroundColor: color }]} />
          <View style={[styles.dot, styles.dot2, { backgroundColor: color }]} />
          <View style={[styles.dot, styles.dot3, { backgroundColor: color }]} />
        </View>
      </View>
    </View>
  );
};

// Loading Spinner Variants
export const LoadingSpinnerSmall: React.FC<Omit<LoadingSpinnerProps, 'size'>> = (props) => (
  <LoadingSpinner {...props} size="small" />
);

export const LoadingSpinnerLarge: React.FC<Omit<LoadingSpinnerProps, 'size'>> = (props) => (
  <LoadingSpinner {...props} size="large" />
);

export const LoadingSpinnerOverlay: React.FC<LoadingSpinnerProps> = (props) => (
  <LoadingSpinner {...props} overlay fullScreen />
);

export const LoadingSpinnerInline: React.FC<LoadingSpinnerProps> = (props) => (
  <View style={styles.inlineContainer}>
    <LoadingSpinner {...props} size="small" />
  </View>
);

// Custom Hook for Loading States
export const useLoadingSpinner = () => {
  const [loading, setLoading] = React.useState(false);
  const [loadingText, setLoadingText] = React.useState<string | undefined>();

  const showLoading = (text?: string) => {
    setLoadingText(text);
    setLoading(true);
  };

  const hideLoading = () => {
    setLoading(false);
    setLoadingText(undefined);
  };

  const LoadingComponent = () => (
    loading ? (
      <LoadingSpinnerOverlay
        text={loadingText}
        color={COLORS.primary}
      />
    ) : null
  );

  return {
    loading,
    showLoading,
    hideLoading,
    LoadingComponent,
  };
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  fullScreenContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },

  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.overlayLight,
    zIndex: 9999,
  },

  content: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: COLORS.white,
    borderRadius: 15,
    shadowColor: COLORS.black,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    minWidth: 120,
    maxWidth: width * 0.8,
  },

  spinnerContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },

  spinner: {
    position: 'absolute',
  },

  customSpinner: {
    borderWidth: 2,
    borderRadius: 25,
    borderStyle: 'solid',
    opacity: 0.3,
  },

  text: {
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
    marginBottom: 10,
    color: COLORS.textSecondary,
  },

  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },

  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 2,
  },

  dot1: {
    opacity: 0.4,
  },

  dot2: {
    opacity: 0.7,
  },

  dot3: {
    opacity: 1,
  },

  inlineContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
});

export default LoadingSpinner;
