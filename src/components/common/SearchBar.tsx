import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  ViewStyle,
  TextStyle,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { COLORS, THEME_CONFIG } from '../../utils/theme/colors';

const { width: screenWidth } = Dimensions.get('window');

interface SearchBarProps {
  value: string;
  onChangeText?: (text: string) => void;
  onSubmit?: (text: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  onCancel?: () => void;
  placeholder?: string;
  size?: 'small' | 'medium' | 'large';
  variant?: 'default' | 'outlined' | 'filled' | 'minimal';
  showCancelButton?: boolean;
  showSearchIcon?: boolean;
  showClearButton?: boolean;
  autoFocus?: boolean;
  disabled?: boolean;
  maxLength?: number;
  debounceTime?: number;
  style?: ViewStyle;
  inputStyle?: TextStyle;
  onClearPress?: () => void;
}

const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChangeText,
  onSubmit,
  onFocus,
  onBlur,
  onCancel,
  placeholder = 'البحث...',
  size = 'medium',
  variant = 'default',
  showCancelButton = false,
  showSearchIcon = true,
  showClearButton = true,
  autoFocus = false,
  disabled = false,
  maxLength,
  debounceTime = 300,
  style,
  inputStyle,
  onClearPress,
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [inputValue, setInputValue] = useState(value);

  const inputRef = useRef<TextInput>(null);
  const debounceTimer = useRef<NodeJS.Timeout>();
  const cancelAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setInputValue(value);
  }, [value]);

  useEffect(() => {
    Animated.timing(cancelAnimation, {
      toValue: isFocused && showCancelButton ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [isFocused, showCancelButton]);

  // Handle text change with debouncing
  const handleTextChange = (text: string) => {
    setInputValue(text);

    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    if (debounceTime > 0) {
      debounceTimer.current = setTimeout(() => {
        onChangeText?.(text);
      }, debounceTime);
    } else {
      onChangeText?.(text);
    }
  };

  // Handle focus
  const handleFocus = () => {
    setIsFocused(true);
    onFocus?.();
  };

  // Handle blur
  const handleBlur = () => {
    setIsFocused(false);
    onBlur?.();
  };

  // Handle submit
  const handleSubmit = () => {
    onSubmit?.(inputValue);
    inputRef.current?.blur();
  };

  // Handle clear
  const handleClear = () => {
    setInputValue('');
    onChangeText?.('');
    onClearPress?.();
    inputRef.current?.focus();
  };

  // Handle cancel
  const handleCancel = () => {
    setInputValue('');
    onChangeText?.('');
    inputRef.current?.blur();
    onCancel?.();
  };

  // Get size styles
  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return {
          height: 36,
          fontSize: 14,
          paddingHorizontal: 12,
          iconSize: 16,
        };
      case 'large':
        return {
          height: 52,
          fontSize: 18,
          paddingHorizontal: 20,
          iconSize: 24,
        };
      case 'medium':
      default:
        return {
          height: 44,
          fontSize: 16,
          paddingHorizontal: 16,
          iconSize: 20,
        };
    }
  };

  // Get variant styles
  const getVariantStyles = () => {
    switch (variant) {
      case 'outlined':
        return {
          borderWidth: 1,
          borderColor: isFocused ? COLORS.primary : COLORS.border,
          backgroundColor: COLORS.white,
        };
      case 'filled':
        return {
          borderWidth: 0,
          backgroundColor: COLORS.gray100,
        };
      case 'minimal':
        return {
          borderWidth: 0,
          backgroundColor: 'transparent',
        };
      case 'default':
      default:
        return {
          borderWidth: 1,
          borderColor: isFocused ? COLORS.primary : COLORS.border,
          backgroundColor: COLORS.white,
        };
    }
  };

  const sizeStyles = getSizeStyles();
  const variantStyles = getVariantStyles();

  const containerStyle = [
    styles.container,
    {
      height: sizeStyles.height,
      paddingHorizontal: sizeStyles.paddingHorizontal,
      ...variantStyles,
    },
    disabled && styles.disabled,
    isFocused && styles.focused,
    style,
  ];

  const textInputStyle = [
    styles.input,
    {
      fontSize: sizeStyles.fontSize,
    },
    showSearchIcon && styles.inputWithIcon,
    inputStyle,
  ];

  return (
    <View style={styles.wrapper}>
      <View style={containerStyle}>
        {/* Search Icon */}
        {showSearchIcon && (
          <TouchableOpacity
            style={styles.iconButton}
            onPress={handleSubmit}
            disabled={disabled}
          >
            <Icon
              name="search"
              size={sizeStyles.iconSize}
              color={isFocused ? COLORS.primary : COLORS.textMuted}
            />
          </TouchableOpacity>
        )}

        {/* Text Input */}
        <TextInput
          ref={inputRef}
          style={textInputStyle}
          value={inputValue}
          onChangeText={handleTextChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onSubmitEditing={handleSubmit}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textMuted}
          autoFocus={autoFocus}
          editable={!disabled}
          maxLength={maxLength}
          returnKeyType="search"
          textAlign="right"
          selectTextOnFocus
        />

        {/* Clear Button */}
        {showClearButton && inputValue.length > 0 && !disabled && (
          <TouchableOpacity
            style={styles.iconButton}
            onPress={handleClear}
          >
            <Icon
              name="clear"
              size={sizeStyles.iconSize - 2}
              color={COLORS.textMuted}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Cancel Button */}
      {showCancelButton && (
        <Animated.View
          style={[
            styles.cancelContainer,
            {
              width: cancelAnimation.interpolate({
                inputRange: [0, 1],
                outputRange: [0, 80],
              }),
              opacity: cancelAnimation,
            },
          ]}
        >
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={handleCancel}
          >
            <Icon name="close" size={20} color={COLORS.primary} />
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: THEME_CONFIG.borderRadius.full,
    flex: 1,
  },

  focused: {
    shadowColor: COLORS.primary,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },

  disabled: {
    opacity: 0.6,
  },

  iconButton: {
    padding: 4,
    marginHorizontal: 4,
  },

  input: {
    flex: 1,
    color: COLORS.textPrimary,
    includeFontPadding: false,
  },

  inputWithIcon: {
    marginLeft: 8,
  },

  cancelContainer: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },

  cancelButton: {
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default SearchBar;
