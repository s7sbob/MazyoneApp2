import React, { useState, useRef, forwardRef, useImperativeHandle } from 'react';
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  ViewStyle,
  TextStyle,
  TextInputProps,
  Dimensions,
  KeyboardTypeOptions,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { COLORS, THEME_CONFIG } from '../../utils/theme/colors';

const { width } = Dimensions.get('window');

interface CustomInputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
  type?: 'text' | 'email' | 'password' | 'phone' | 'number' | 'url' | 'search';
  error?: string;
  success?: string;
  disabled?: boolean;
  required?: boolean;
  icon?: string;
  iconPosition?: 'left' | 'right';
  onIconPress?: () => void;
  clearable?: boolean;
  maxLength?: number;
  hint?: string;
  size?: 'small' | 'medium' | 'large';
  variant?: 'default' | 'outlined' | 'filled' | 'underlined';
  rounded?: boolean;
  multiline?: boolean;
  numberOfLines?: number;
  autoGrow?: boolean;
  showCharacterCount?: boolean;
  prefix?: string;
  suffix?: string;
  mask?: string;
  formatter?: (text: string) => string;
  validator?: (text: string) => string | null;
  debounceTime?: number;
  style?: ViewStyle;
  inputStyle?: TextStyle;
  labelStyle?: TextStyle;
  errorStyle?: TextStyle;
  hintStyle?: TextStyle;
}

export interface CustomInputRef {
  focus: () => void;
  blur: () => void;
  clear: () => void;
  getValue: () => string;
  setValue: (text: string) => void;
  validate: () => boolean;
}

const CustomInput = forwardRef<CustomInputRef, CustomInputProps>(({
  label,
  placeholder,
  value,
  onChangeText,
  type = 'text',
  error,
  success,
  disabled = false,
  required = false,
  icon,
  iconPosition = 'left',
  onIconPress,
  clearable = false,
  maxLength,
  hint,
  size = 'medium',
  variant = 'default',
  rounded = false,
  multiline = false,
  numberOfLines = 1,
  autoGrow = false,
  showCharacterCount = false,
  prefix,
  suffix,
  mask,
  formatter,
  validator,
  debounceTime = 0,
  style,
  inputStyle,
  labelStyle,
  errorStyle,
  hintStyle,
  ...props
}, ref) => {
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [inputHeight, setInputHeight] = useState(0);
  const [localError, setLocalError] = useState<string | null>(null);

  const inputRef = useRef<TextInput>(null);
  const animatedLabel = useRef(new Animated.Value(value ? 1 : 0)).current;
  const debounceTimer = useRef<NodeJS.Timeout>();

  // Expose methods through ref
  useImperativeHandle(ref, () => ({
    focus: () => inputRef.current?.focus(),
    blur: () => inputRef.current?.blur(),
    clear: () => handleChangeText(''),
    getValue: () => value,
    setValue: (text: string) => handleChangeText(text),
    validate: () => {
      if (validator) {
        const validationError = validator(value);
        setLocalError(validationError);
        return !validationError;
      }
      return true;
    },
  }));

  // Get keyboard type based on input type
  const getKeyboardType = (): KeyboardTypeOptions => {
    switch (type) {
      case 'email':
        return 'email-address';
      case 'phone':
        return 'phone-pad';
      case 'number':
        return 'numeric';
      case 'url':
        return 'url';
      default:
        return 'default';
    }
  };

  // Get input icon based on type
  const getTypeIcon = () => {
    if (icon) return icon;

    switch (type) {
      case 'email':
        return 'email';
      case 'password':
        return isPasswordVisible ? 'visibility-off' : 'visibility';
      case 'phone':
        return 'phone';
      case 'search':
        return 'search';
      case 'url':
        return 'link';
      default:
        return undefined;
    }
  };

  // Handle text change
  const handleChangeText = (text: string) => {
    let processedText = text;

    // Apply mask if provided
    if (mask) {
      processedText = applyMask(text, mask);
    }

    // Apply formatter if provided
    if (formatter) {
      processedText = formatter(processedText);
    }

    // Clear local error when user starts typing
    if (localError) {
      setLocalError(null);
    }

    // Debounced validation
    if (debounceTime > 0 && validator) {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
      debounceTimer.current = setTimeout(() => {
        const validationError = validator(processedText);
        setLocalError(validationError);
      }, debounceTime);
    }

    onChangeText(processedText);
  };

  // Apply mask to text
  const applyMask = (text: string, maskPattern: string) => {
    let maskedText = '';
    let textIndex = 0;

    for (let i = 0; i < maskPattern.length && textIndex < text.length; i++) {
      if (maskPattern[i] === '9') {
        if (/\d/.test(text[textIndex])) {
          maskedText += text[textIndex];
          textIndex++;
        } else {
          break;
        }
      } else if (maskPattern[i] === 'A') {
        if (/[a-zA-Z]/.test(text[textIndex])) {
          maskedText += text[textIndex];
          textIndex++;
        } else {
          break;
        }
      } else if (maskPattern[i] === '*') {
        maskedText += text[textIndex];
        textIndex++;
      } else {
        maskedText += maskPattern[i];
      }
    }

    return maskedText;
  };

  // Handle focus
  const handleFocus = () => {
    setIsFocused(true);
    Animated.timing(animatedLabel, {
      toValue: 1,
      duration: 200,
      useNativeDriver: false,
    }).start();
  };

  // Handle blur
  const handleBlur = () => {
    setIsFocused(false);
    if (!value) {
      Animated.timing(animatedLabel, {
        toValue: 0,
        duration: 200,
        useNativeDriver: false,
      }).start();
    }
  };

  // Handle icon press
  const handleIconPress = () => {
    if (type === 'password') {
      setIsPasswordVisible(!isPasswordVisible);
    } else if (onIconPress) {
      onIconPress();
    }
  };

  // Get size styles
  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return {
          height: 40,
          fontSize: 14,
          paddingHorizontal: 12,
          iconSize: 18,
        };
      case 'medium':
        return {
          height: 48,
          fontSize: 16,
          paddingHorizontal: 16,
          iconSize: 20,
        };
      case 'large':
        return {
          height: 56,
          fontSize: 18,
          paddingHorizontal: 20,
          iconSize: 24,
        };
      default:
        return {
          height: 48,
          fontSize: 16,
          paddingHorizontal: 16,
          iconSize: 20,
        };
    }
  };

  // Get variant styles
  const getVariantStyles = () => {
    const hasError = error || localError;
    const hasSuccess = success && !hasError;

    switch (variant) {
      case 'outlined':
        return {
          borderWidth: 1,
          borderColor: hasError
            ? COLORS.borderError
            : hasSuccess
            ? COLORS.borderSuccess
            : isFocused
            ? COLORS.borderFocus
            : COLORS.border,
          backgroundColor: COLORS.inputBackground,
        };
      case 'filled':
        return {
          borderWidth: 0,
          borderColor: 'transparent',
          backgroundColor: hasError
            ? COLORS.errorAlpha10
            : hasSuccess
            ? COLORS.successAlpha10
            : COLORS.gray100,
        };
      case 'underlined':
        return {
          borderWidth: 0,
          borderBottomWidth: 2,
          borderColor: hasError
            ? COLORS.borderError
            : hasSuccess
            ? COLORS.borderSuccess
            : isFocused
            ? COLORS.borderFocus
            : COLORS.border,
          backgroundColor: 'transparent',
          borderRadius: 0,
        };
      default:
        return {
          borderWidth: 1,
          borderColor: hasError
            ? COLORS.borderError
            : hasSuccess
            ? COLORS.borderSuccess
            : isFocused
            ? COLORS.borderFocus
            : COLORS.inputBorder,
          backgroundColor: disabled ? COLORS.inputDisabled : COLORS.inputBackground,
        };
    }
  };

  const sizeStyles = getSizeStyles();
  const variantStyles = getVariantStyles();
  const currentError = error || localError;
  const typeIcon = getTypeIcon();
  const shouldShowIcon = typeIcon && (iconPosition === 'left' || !icon);
  const shouldShowRightIcon = (typeIcon && iconPosition === 'right') || clearable || type === 'password';

  // Container styles
  const containerStyle = [
    styles.container,
    style,
  ];

  // Input container styles
  const inputContainerStyle = [
    styles.inputContainer,
    {
      height: multiline && autoGrow
        ? Math.max(sizeStyles.height, inputHeight)
        : multiline
        ? sizeStyles.height * numberOfLines
        : sizeStyles.height,
      paddingHorizontal: sizeStyles.paddingHorizontal,
      ...variantStyles,
    },
    rounded && styles.rounded,
    disabled && styles.disabled,
    isFocused && styles.focused,
    currentError && styles.error,
    success && !currentError && styles.success,
  ];

  // Input text styles
  const textInputStyle = [
    styles.input,
    {
      fontSize: sizeStyles.fontSize,
      color: disabled ? COLORS.textMuted : COLORS.inputText,
    },
    shouldShowIcon && styles.inputWithLeftIcon,
    shouldShowRightIcon && styles.inputWithRightIcon,
    multiline && styles.multilineInput,
    inputStyle,
  ];

  // Label styles
  const labelAnimatedStyle = {
    position: 'absolute' as const,
    left: shouldShowIcon ? sizeStyles.paddingHorizontal + sizeStyles.iconSize + 8 : sizeStyles.paddingHorizontal,
    top: animatedLabel.interpolate({
      inputRange: [0, 1],
      outputRange: [sizeStyles.height / 2 - sizeStyles.fontSize / 2, -8],
    }),
    fontSize: animatedLabel.interpolate({
      inputRange: [0, 1],
      outputRange: [sizeStyles.fontSize, 12],
    }),
    color: currentError
      ? COLORS.error
      : success && !currentError
      ? COLORS.success
      : isFocused
      ? COLORS.primary
      : COLORS.textMuted,
    backgroundColor: variant === 'outlined' || variant === 'default' ? COLORS.white : 'transparent',
    paddingHorizontal: variant === 'outlined' || variant === 'default' ? 4 : 0,
    zIndex: 1,
  };

  return (
    <View style={containerStyle}>
      {/* Static Label */}
      {label && variant === 'underlined' && (
        <Text style={[styles.staticLabel, labelStyle]}>
          {label}
          {required && <Text style={styles.required}> *</Text>}
        </Text>
      )}

      {/* Input Container */}
      <View style={inputContainerStyle}>
        {/* Animated Label */}
        {label && variant !== 'underlined' && (
          <Animated.Text style={[labelAnimatedStyle, labelStyle]}>
            {label}
            {required && <Text style={styles.required}> *</Text>}
          </Animated.Text>
        )}

        {/* Prefix */}
        {prefix && (
          <Text style={[styles.prefix, { fontSize: sizeStyles.fontSize }]}>
            {prefix}
          </Text>
        )}

        {/* Left Icon */}
        {shouldShowIcon && iconPosition === 'left' && (
          <TouchableOpacity
            style={styles.iconContainer}
            onPress={handleIconPress}
            disabled={!onIconPress && type !== 'password'}
          >
            <Icon
              name={typeIcon}
              size={sizeStyles.iconSize}
              color={currentError
                ? COLORS.error
                : success && !currentError
                ? COLORS.success
                : isFocused
                ? COLORS.primary
                : COLORS.textMuted
              }
            />
          </TouchableOpacity>
        )}

        {/* Text Input */}
        <TextInput
          ref={inputRef}
          style={textInputStyle}
          value={value}
          onChangeText={handleChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onContentSizeChange={autoGrow && multiline ? (e) => setInputHeight(e.nativeEvent.contentSize.height + 20) : undefined}
          placeholder={isFocused || !label ? placeholder : ''}
          placeholderTextColor={COLORS.inputPlaceholder}
          keyboardType={getKeyboardType()}
          secureTextEntry={type === 'password' && !isPasswordVisible}
          editable={!disabled}
          multiline={multiline}
          numberOfLines={multiline ? numberOfLines : 1}
          maxLength={maxLength}
          textAlign="right"
          {...props}
        />

        {/* Suffix */}
        {suffix && (
          <Text style={[styles.suffix, { fontSize: sizeStyles.fontSize }]}>
            {suffix}
          </Text>
        )}

        {/* Right Icons */}
        {shouldShowRightIcon && (
          <View style={styles.rightIconsContainer}>
            {/* Clear Button */}
            {clearable && value.length > 0 && !disabled && (
              <TouchableOpacity
                style={styles.iconContainer}
                onPress={() => handleChangeText('')}
              >
                <Icon
                  name="clear"
                  size={sizeStyles.iconSize - 2}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>
            )}

            {/* Password Toggle or Right Icon */}
            {(type === 'password' || (shouldShowIcon && iconPosition === 'right')) && (
              <TouchableOpacity
                style={styles.iconContainer}
                onPress={handleIconPress}
                disabled={!onIconPress && type !== 'password'}
              >
                <Icon
                  name={typeIcon}
                  size={sizeStyles.iconSize}
                  color={currentError
                    ? COLORS.error
                    : success && !currentError
                    ? COLORS.success
                    : isFocused
                    ? COLORS.primary
                    : COLORS.textMuted
                  }
                />
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      {/* Bottom Section */}
      <View style={styles.bottomSection}>
        {/* Error Message */}
        {currentError && (
          <Text style={[styles.errorText, errorStyle]}>
            {currentError}
          </Text>
        )}

        {/* Success Message */}
        {success && !currentError && (
          <Text style={[styles.successText]}>
            {success}
          </Text>
        )}

        {/* Hint */}
        {hint && !currentError && !success && (
          <Text style={[styles.hintText, hintStyle]}>
            {hint}
          </Text>
        )}

        {/* Character Count */}
        {showCharacterCount && maxLength && (
          <Text style={styles.characterCount}>
            {value.length}/{maxLength}
          </Text>
        )}
      </View>
    </View>
  );
});

// Input Variants as Separate Components
export const OutlinedInput: React.FC<Omit<CustomInputProps, 'variant'>> = (props) => (
  <CustomInput {...props} variant="outlined" />
);

export const FilledInput: React.FC<Omit<CustomInputProps, 'variant'>> = (props) => (
  <CustomInput {...props} variant="filled" />
);

export const UnderlinedInput: React.FC<Omit<CustomInputProps, 'variant'>> = (props) => (
  <CustomInput {...props} variant="underlined" />
);

// Specialized Input Components
export const EmailInput: React.FC<Omit<CustomInputProps, 'type'>> = (props) => (
  <CustomInput {...props} type="email" />
);

export const PasswordInput: React.FC<Omit<CustomInputProps, 'type'>> = (props) => (
  <CustomInput {...props} type="password" />
);

export const PhoneInput: React.FC<Omit<CustomInputProps, 'type'>> = (props) => (
  <CustomInput {...props} type="phone" mask="999-999-9999" />
);

export const SearchInput: React.FC<Omit<CustomInputProps, 'type'>> = (props) => (
  <CustomInput {...props} type="search" clearable />
);

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },

  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: THEME_CONFIG.borderRadius.md,
    position: 'relative',
  },

  rounded: {
    borderRadius: THEME_CONFIG.borderRadius.full,
  },

  disabled: {
    opacity: 0.6,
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

  error: {
    borderColor: COLORS.borderError,
  },

  success: {
    borderColor: COLORS.borderSuccess,
  },

  input: {
    flex: 1,
    color: COLORS.inputText,
    textAlignVertical: 'center',
    includeFontPadding: false,
  },

  inputWithLeftIcon: {
    marginLeft: 8,
  },

  inputWithRightIcon: {
    marginRight: 8,
  },

  multilineInput: {
    textAlignVertical: 'top',
    paddingTop: 12,
  },

  staticLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textSecondary,
    marginBottom: 8,
  },

  required: {
    color: COLORS.error,
  },

  iconContainer: {
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },

  rightIconsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  prefix: {
    color: COLORS.textMuted,
    marginRight: 8,
  },

  suffix: {
    color: COLORS.textMuted,
    marginLeft: 8,
  },

  bottomSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    minHeight: 20,
  },

  errorText: {
    fontSize: 12,
    color: COLORS.error,
    flex: 1,
  },

  successText: {
    fontSize: 12,
    color: COLORS.success,
    flex: 1,
  },

  hintText: {
    fontSize: 12,
    color: COLORS.textMuted,
    flex: 1,
  },

  characterCount: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginLeft: 8,
  },
});

CustomInput.displayName = 'CustomInput';

export default CustomInput;
