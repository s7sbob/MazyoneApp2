import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
  ActivityIndicator,
  View,
  Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { COLORS, THEME_CONFIG } from '../../utils/theme/colors';

const { width } = Dimensions.get('window');

interface CustomButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'accent' | 'outline' | 'ghost' | 'danger' | 'success' | 'warning';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
  icon?: string;
  iconPosition?: 'left' | 'right';
  iconSize?: number;
  fullWidth?: boolean;
  rounded?: boolean;
  shadow?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  activeOpacity?: number;
}

const CustomButton: React.FC<CustomButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  icon,
  iconPosition = 'left',
  iconSize,
  fullWidth = false,
  rounded = false,
  shadow = true,
  style,
  textStyle,
  activeOpacity = 0.8,
}) => {
  // Button Styles Based on Variant
  const getVariantStyles = () => {
    switch (variant) {
      case 'primary':
        return {
          backgroundColor: disabled ? COLORS.buttonDisabled : COLORS.buttonPrimary,
          borderColor: 'transparent',
          textColor: disabled ? COLORS.buttonDisabledText : COLORS.textOnPrimary,
        };
      case 'secondary':
        return {
          backgroundColor: disabled ? COLORS.buttonDisabled : COLORS.buttonSecondary,
          borderColor: 'transparent',
          textColor: disabled ? COLORS.buttonDisabledText : COLORS.textOnSecondary,
        };
      case 'accent':
        return {
          backgroundColor: disabled ? COLORS.buttonDisabled : COLORS.buttonAccent,
          borderColor: 'transparent',
          textColor: disabled ? COLORS.buttonDisabledText : COLORS.textOnAccent,
        };
      case 'outline':
        return {
          backgroundColor: COLORS.buttonOutline,
          borderColor: disabled ? COLORS.buttonDisabled : COLORS.buttonOutlineBorder,
          textColor: disabled ? COLORS.buttonDisabledText : COLORS.textPrimary,
        };
      case 'ghost':
        return {
          backgroundColor: 'transparent',
          borderColor: 'transparent',
          textColor: disabled ? COLORS.buttonDisabledText : COLORS.primary,
        };
      case 'danger':
        return {
          backgroundColor: disabled ? COLORS.buttonDisabled : COLORS.buttonDanger,
          borderColor: 'transparent',
          textColor: disabled ? COLORS.buttonDisabledText : COLORS.textOnError,
        };
      case 'success':
        return {
          backgroundColor: disabled ? COLORS.buttonDisabled : COLORS.success,
          borderColor: 'transparent',
          textColor: disabled ? COLORS.buttonDisabledText : COLORS.textOnSuccess,
        };
      case 'warning':
        return {
          backgroundColor: disabled ? COLORS.buttonDisabled : COLORS.warning,
          borderColor: 'transparent',
          textColor: disabled ? COLORS.buttonDisabledText : COLORS.textOnWarning,
        };
      default:
        return {
          backgroundColor: COLORS.buttonPrimary,
          borderColor: 'transparent',
          textColor: COLORS.textOnPrimary,
        };
    }
  };

  // Size Styles
  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return {
          paddingVertical: 8,
          paddingHorizontal: 16,
          minHeight: 36,
          fontSize: 14,
        };
      case 'medium':
        return {
          paddingVertical: 12,
          paddingHorizontal: 20,
          minHeight: 44,
          fontSize: 16,
        };
      case 'large':
        return {
          paddingVertical: 16,
          paddingHorizontal: 24,
          minHeight: 52,
          fontSize: 18,
        };
      default:
        return {
          paddingVertical: 12,
          paddingHorizontal: 20,
          minHeight: 44,
          fontSize: 16,
        };
    }
  };

  const variantStyles = getVariantStyles();
  const sizeStyles = getSizeStyles();
  const calculatedIconSize = iconSize || (size === 'small' ? 16 : size === 'large' ? 24 : 20);

  const buttonStyle = [
    styles.button,
    {
      backgroundColor: variantStyles.backgroundColor,
      borderColor: variantStyles.borderColor,
      paddingVertical: sizeStyles.paddingVertical,
      paddingHorizontal: sizeStyles.paddingHorizontal,
      minHeight: sizeStyles.minHeight,
    },
    fullWidth && styles.fullWidth,
    rounded && styles.rounded,
    shadow && variant !== 'ghost' && variant !== 'outline' && styles.shadow,
    disabled && styles.disabled,
    style,
  ];

  const textStyleFinal = [
    styles.text,
    {
      color: variantStyles.textColor,
      fontSize: sizeStyles.fontSize,
    },
    textStyle,
  ];

  const renderContent = () => {
    if (loading) {
      return (
        <View style={styles.contentContainer}>
          <ActivityIndicator
            size="small"
            color={variantStyles.textColor}
            style={styles.loadingSpinner}
          />
          <Text style={textStyleFinal}>جاري التحميل...</Text>
        </View>
      );
    }

    if (icon) {
      return (
        <View style={styles.contentContainer}>
          {iconPosition === 'left' && (
            <Icon
              name={icon}
              size={calculatedIconSize}
              color={variantStyles.textColor}
              style={styles.iconLeft}
            />
          )}
          <Text style={textStyleFinal}>{title}</Text>
          {iconPosition === 'right' && (
            <Icon
              name={icon}
              size={calculatedIconSize}
              color={variantStyles.textColor}
              style={styles.iconRight}
            />
          )}
        </View>
      );
    }

    return <Text style={textStyleFinal}>{title}</Text>;
  };

  return (
    <TouchableOpacity
      style={buttonStyle}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={activeOpacity}
    >
      {renderContent()}
    </TouchableOpacity>
  );
};

// Button Variants as Separate Components
export const PrimaryButton: React.FC<Omit<CustomButtonProps, 'variant'>> = (props) => (
  <CustomButton {...props} variant="primary" />
);

export const SecondaryButton: React.FC<Omit<CustomButtonProps, 'variant'>> = (props) => (
  <CustomButton {...props} variant="secondary" />
);

export const AccentButton: React.FC<Omit<CustomButtonProps, 'variant'>> = (props) => (
  <CustomButton {...props} variant="accent" />
);

export const OutlineButton: React.FC<Omit<CustomButtonProps, 'variant'>> = (props) => (
  <CustomButton {...props} variant="outline" />
);

export const GhostButton: React.FC<Omit<CustomButtonProps, 'variant'>> = (props) => (
  <CustomButton {...props} variant="ghost" />
);

export const DangerButton: React.FC<Omit<CustomButtonProps, 'variant'>> = (props) => (
  <CustomButton {...props} variant="danger" />
);

export const SuccessButton: React.FC<Omit<CustomButtonProps, 'variant'>> = (props) => (
  <CustomButton {...props} variant="success" />
);

export const WarningButton: React.FC<Omit<CustomButtonProps, 'variant'>> = (props) => (
  <CustomButton {...props} variant="warning" />
);

const styles = StyleSheet.create({
  button: {
    borderRadius: THEME_CONFIG.borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },

  fullWidth: {
    width: '100%',
  },

  rounded: {
    borderRadius: THEME_CONFIG.borderRadius.full,
  },

  shadow: {
    shadowColor: COLORS.black,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },

  disabled: {
    opacity: 0.6,
  },

  text: {
    fontWeight: '600',
    textAlign: 'center',
  },

  contentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },

  loadingSpinner: {
    marginRight: 8,
  },

  iconLeft: {
    marginRight: 8,
  },

  iconRight: {
    marginLeft: 8,
  },
});

export default CustomButton;
