import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  ViewStyle,
  TextStyle,
  Image,
  ImageSourcePropType,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { COLORS, THEME_CONFIG } from '../../utils/theme/colors';
import CustomButton from './CustomButton';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface EmptyStateProps {
  icon?: string;
  image?: ImageSourcePropType;
  title: string;
  description?: string;
  buttonText?: string;
  onButtonPress?: () => void;
  secondaryButtonText?: string;
  onSecondaryButtonPress?: () => void;
  type?: 'default' | 'error' | 'search' | 'network' | 'maintenance' | 'success' | 'loading';
  size?: 'small' | 'medium' | 'large';
  animated?: boolean;
  showAnimation?: boolean;
  backgroundColor?: string;
  iconColor?: string;
  textColor?: string;
  buttonVariant?: 'primary' | 'secondary' | 'outline';
  centered?: boolean;
  fullScreen?: boolean;
  style?: ViewStyle;
  titleStyle?: TextStyle;
  descriptionStyle?: TextStyle;
  iconSize?: number;
  customContent?: React.ReactNode;
  onRetry?: () => void;
  retryText?: string;
  showRetryButton?: boolean;
  imageStyle?: ViewStyle;
  containerPadding?: number;
}

const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  image,
  title,
  description,
  buttonText,
  onButtonPress,
  secondaryButtonText,
  onSecondaryButtonPress,
  type = 'default',
  size = 'medium',
  animated = true,
  showAnimation = true,
  backgroundColor,
  iconColor,
  textColor,
  buttonVariant = 'primary',
  centered = true,
  fullScreen = false,
  style,
  titleStyle,
  descriptionStyle,
  iconSize,
  customContent,
  onRetry,
  retryText = 'إعادة المحاولة',
  showRetryButton = false,
  imageStyle,
  containerPadding = 20,
}) => {
  const fadeAnimation = useRef(new Animated.Value(0)).current;
  const scaleAnimation = useRef(new Animated.Value(0.8)).current;
  const bounceAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (animated && showAnimation) {
      startAnimation();
    } else {
      fadeAnimation.setValue(1);
      scaleAnimation.setValue(1);
    }
  }, [animated, showAnimation]);

  const startAnimation = () => {
    Animated.parallel([
      Animated.timing(fadeAnimation, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnimation, {
        toValue: 1,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(bounceAnimation, {
            toValue: 1,
            duration: 2000,
            useNativeDriver: true,
          }),
          Animated.timing(bounceAnimation, {
            toValue: 0,
            duration: 2000,
            useNativeDriver: true,
          }),
        ])
      ),
    ]).start();
  };

  // Get type-specific configurations
  const getTypeConfig = () => {
    switch (type) {
      case 'error':
        return {
          defaultIcon: 'error-outline',
          iconColor: COLORS.error,
          title: title || 'حدث خطأ ما',
          description: description || 'حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.',
          buttonText: buttonText || 'إعادة المحاولة',
          showRetry: true,
        };
      case 'search':
        return {
          defaultIcon: 'search-off',
          iconColor: COLORS.textMuted,
          title: title || 'لا توجد نتائج',
          description: description || 'لم نتمكن من العثور على نتائج مطابقة لبحثك.',
          buttonText: buttonText || 'مسح البحث',
          showRetry: false,
        };
      case 'network':
        return {
          defaultIcon: 'wifi-off',
          iconColor: COLORS.warning,
          title: title || 'لا يوجد اتصال بالإنترنت',
          description: description || 'تحقق من اتصالك بالإنترنت وحاول مرة أخرى.',
          buttonText: buttonText || 'إعادة المحاولة',
          showRetry: true,
        };
      case 'maintenance':
        return {
          defaultIcon: 'build',
          iconColor: COLORS.warning,
          title: title || 'قيد الصيانة',
          description: description || 'الخدمة غير متاحة حالياً. سنعود قريباً.',
          buttonText: buttonText || 'تحديث',
          showRetry: true,
        };
      case 'success':
        return {
          defaultIcon: 'check-circle-outline',
          iconColor: COLORS.success,
          title: title || 'تم بنجاح',
          description: description || 'تمت العملية بنجاح.',
          buttonText: buttonText || 'المتابعة',
          showRetry: false,
        };
      case 'loading':
        return {
          defaultIcon: 'hourglass-empty',
          iconColor: COLORS.primary,
          title: title || 'جاري التحميل...',
          description: description || 'يرجى الانتظار...',
          buttonText: buttonText,
          showRetry: false,
        };
      case 'default':
      default:
        return {
          defaultIcon: 'inbox',
          iconColor: COLORS.textMuted,
          title: title || 'لا توجد عناصر',
          description: description || 'لا توجد عناصر لعرضها في الوقت الحالي.',
          buttonText: buttonText || 'إضافة عنصر',
          showRetry: false,
        };
    }
  };

  // Get size configurations
  const getSizeConfig = () => {
    switch (size) {
      case 'small':
        return {
          iconSize: 48,
          titleSize: 16,
          descriptionSize: 14,
          spacing: 12,
          buttonHeight: 40,
        };
      case 'large':
        return {
          iconSize: 120,
          titleSize: 24,
          descriptionSize: 18,
          spacing: 24,
          buttonHeight: 52,
        };
      case 'medium':
      default:
        return {
          iconSize: 80,
          titleSize: 20,
          descriptionSize: 16,
          spacing: 16,
          buttonHeight: 48,
        };
    }
  };

  const typeConfig = getTypeConfig();
  const sizeConfig = getSizeConfig();
  const finalIconSize = iconSize || sizeConfig.iconSize;
  const finalIconColor = iconColor || typeConfig.iconColor;
  const finalTextColor = textColor || COLORS.textPrimary;

  // Container styles
  const containerStyle = [
    styles.container,
    {
      backgroundColor: backgroundColor || 'transparent',
      padding: containerPadding,
    },
    fullScreen && styles.fullScreen,
    centered && styles.centered,
    style,
  ];

  // Animation styles
  const animatedStyle = {
    opacity: fadeAnimation,
    transform: [
      { scale: scaleAnimation },
      {
        translateY: showAnimation && type === 'loading'
          ? bounceAnimation.interpolate({
              inputRange: [0, 1],
              outputRange: [0, -10],
            })
          : 0,
      },
    ],
  };

  // Render icon or image
  const renderIcon = () => {
    if (image) {
      return (
        <Animated.View style={[styles.imageContainer, animatedStyle]}>
          <Image
            source={image}
            style={[
              styles.image,
              {
                width: finalIconSize,
                height: finalIconSize,
              },
              imageStyle,
            ]}
            resizeMode="contain"
          />
        </Animated.View>
      );
    }

    const iconName = icon || typeConfig.defaultIcon;

    return (
      <Animated.View style={[styles.iconContainer, animatedStyle]}>
        <View
          style={[
            styles.iconBackground,
            {
              width: finalIconSize + 20,
              height: finalIconSize + 20,
              backgroundColor: `${finalIconColor}15`,
            },
          ]}
        >
          <Icon
            name={iconName}
            size={finalIconSize}
            color={finalIconColor}
          />
        </View>
      </Animated.View>
    );
  };

  // Render text content
  const renderTextContent = () => (
    <Animated.View style={[styles.textContainer, animatedStyle]}>
      <Text
        style={[
          styles.title,
          {
            fontSize: sizeConfig.titleSize,
            color: finalTextColor,
            marginBottom: description ? sizeConfig.spacing / 2 : 0,
          },
          titleStyle,
        ]}
      >
        {typeConfig.title}
      </Text>

      {(description || typeConfig.description) && (
        <Text
          style={[
            styles.description,
            {
              fontSize: sizeConfig.descriptionSize,
              color: finalTextColor,
              opacity: 0.7,
            },
            descriptionStyle,
          ]}
        >
          {description || typeConfig.description}
        </Text>
      )}
    </Animated.View>
  );

  // Render buttons
  const renderButtons = () => {
    const hasMainButton = buttonText || typeConfig.buttonText;
    const hasSecondaryButton = secondaryButtonText;
    const hasRetryButton = showRetryButton || typeConfig.showRetry;

    if (!hasMainButton && !hasSecondaryButton && !hasRetryButton) {
      return null;
    }

    return (
      <Animated.View style={[styles.buttonsContainer, animatedStyle]}>
        {/* Main Button */}
        {hasMainButton && onButtonPress && (
          <CustomButton
            title={buttonText || typeConfig.buttonText || ''}
            onPress={onButtonPress}
            variant={buttonVariant}
            size={size}
            style={[
              styles.button,
              { height: sizeConfig.buttonHeight },
              hasSecondaryButton && styles.buttonWithMargin,
            ]}
            fullWidth={!hasSecondaryButton}
          />
        )}

        {/* Secondary Button */}
        {hasSecondaryButton && onSecondaryButtonPress && (
          <CustomButton
            title={secondaryButtonText}
            onPress={onSecondaryButtonPress}
            variant="outline"
            size={size}
            style={[
              styles.button,
              { height: sizeConfig.buttonHeight },
              hasMainButton && styles.buttonWithMargin,
            ]}
            fullWidth={!hasMainButton}
          />
        )}

        {/* Retry Button */}
        {hasRetryButton && onRetry && !hasMainButton && (
          <CustomButton
            title={retryText}
            onPress={onRetry}
            variant="primary"
            size={size}
            icon="refresh"
            style={[
              styles.button,
              { height: sizeConfig.buttonHeight },
            ]}
            fullWidth
          />
        )}
      </Animated.View>
    );
  };

  // Render custom content
  const renderCustomContent = () => {
    if (!customContent) {
      return null;
    }

    return (
      <Animated.View style={[styles.customContent, animatedStyle]}>
        {customContent}
      </Animated.View>
    );
  };

  return (
    <View style={containerStyle}>
      {renderIcon()}
      {renderTextContent()}
      {renderCustomContent()}
      {renderButtons()}
    </View>
  );
};

// Empty State Variants
export const ErrorState: React.FC<Omit<EmptyStateProps, 'type'>> = (props) => (
  <EmptyState {...props} type="error" />
);

export const SearchEmptyState: React.FC<Omit<EmptyStateProps, 'type'>> = (props) => (
  <EmptyState {...props} type="search" />
);

export const NetworkErrorState: React.FC<Omit<EmptyStateProps, 'type'>> = (props) => (
  <EmptyState {...props} type="network" />
);

export const MaintenanceState: React.FC<Omit<EmptyStateProps, 'type'>> = (props) => (
  <EmptyState {...props} type="maintenance" />
);

export const SuccessState: React.FC<Omit<EmptyStateProps, 'type'>> = (props) => (
  <EmptyState {...props} type="success" />
);

export const LoadingState: React.FC<Omit<EmptyStateProps, 'type'>> = (props) => (
  <EmptyState {...props} type="loading" />
);

// Custom Hook for Empty States
export const useEmptyState = () => {
  const [state, setState] = React.useState<{
    show: boolean;
    type: EmptyStateProps['type'];
    title?: string;
    description?: string;
    onRetry?: () => void;
  }>({
    show: false,
    type: 'default',
  });

  const showEmptyState = (options: {
    type?: EmptyStateProps['type'];
    title?: string;
    description?: string;
    onRetry?: () => void;
  }) => {
    setState({
      show: true,
      ...options,
    });
  };

  const hideEmptyState = () => {
    setState(prev => ({ ...prev, show: false }));
  };

  const showError = (title?: string, description?: string, onRetry?: () => void) => {
    showEmptyState({ type: 'error', title, description, onRetry });
  };

  const showNetworkError = (onRetry?: () => void) => {
    showEmptyState({ type: 'network', onRetry });
  };

  const showSearchEmpty = (searchTerm?: string) => {
    showEmptyState({
      type: 'search',
      description: searchTerm
        ? `لا توجد نتائج لـ "${searchTerm}"`
        : undefined,
    });
  };

  const showLoading = (title?: string, description?: string) => {
    showEmptyState({ type: 'loading', title, description });
  };

  return {
    state,
    showEmptyState,
    hideEmptyState,
    showError,
    showNetworkError,
    showSearchEmpty,
    showLoading,
  };
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  fullScreen: {
    flex: 1,
    width: screenWidth,
    height: screenHeight,
  },

  centered: {
    flex: 1,
    justifyContent: 'center',
  },

  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  iconBackground: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 50,
  },

  imageContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  image: {
    borderRadius: THEME_CONFIG.borderRadius.md,
  },

  textContainer: {
    alignItems: 'center',
    marginBottom: 24,
    paddingHorizontal: 20,
  },

  title: {
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 28,
  },

  description: {
    textAlign: 'center',
    lineHeight: 24,
    marginTop: 8,
  },

  buttonsContainer: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 20,
  },

  button: {
    marginVertical: 6,
  },

  buttonWithMargin: {
    marginHorizontal: 8,
  },

  customContent: {
    alignItems: 'center',
    marginBottom: 24,
    paddingHorizontal: 20,
  },
});

export default EmptyState;
