import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  StatusBar,
  Platform,
  Dimensions,
  ViewStyle,
  TextStyle,
  SafeAreaView,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, THEME_CONFIG } from '../../utils/theme/colors';
import SearchBar from './SearchBar';
import CustomButton from './CustomButton';

const { width: screenWidth } = Dimensions.get('window');

interface HeaderAction {
  id: string;
  icon: string;
  label?: string;
  onPress: () => void;
  badge?: number;
  color?: string;
  disabled?: boolean;
}

interface HeaderProps {
  title?: string;
  subtitle?: string;
  showBackButton?: boolean;
  backButtonIcon?: string;
  onBackPress?: () => void;
  showSearch?: boolean;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (text: string) => void;
  onSearchSubmit?: (text: string) => void;
  showNotifications?: boolean;
  notificationCount?: number;
  onNotificationPress?: () => void;
  actions?: HeaderAction[];
  variant?: 'default' | 'transparent' | 'colored' | 'gradient' | 'minimal';
  size?: 'small' | 'medium' | 'large';
  position?: 'fixed' | 'static' | 'sticky';
  backgroundColor?: string;
  textColor?: string;
  showShadow?: boolean;
  centerTitle?: boolean;
  expandable?: boolean;
  expanded?: boolean;
  onExpandToggle?: (expanded: boolean) => void;
  customLeft?: React.ReactNode;
  customCenter?: React.ReactNode;
  customRight?: React.ReactNode;
  style?: ViewStyle;
  titleStyle?: TextStyle;
  subtitleStyle?: TextStyle;
  statusBarStyle?: 'default' | 'light-content' | 'dark-content';
  statusBarBackgroundColor?: string;
  rightContent?: React.ReactNode;
  leftContent?: React.ReactNode;
}

const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  showBackButton = false,
  backButtonIcon = 'arrow-back',
  onBackPress,
  showSearch = false,
  searchPlaceholder = 'البحث...',
  searchValue = '',
  onSearchChange,
  onSearchSubmit,
  showNotifications = false,
  notificationCount = 0,
  onNotificationPress,
  actions = [],
  variant = 'default',
  size = 'medium',
  position = 'static',
  backgroundColor,
  textColor,
  showShadow = true,
  centerTitle = true,
  expandable = false,
  expanded = false,
  onExpandToggle,
  customLeft,
  customCenter,
  customRight,
  style,
  titleStyle,
  subtitleStyle,
  statusBarStyle = 'dark-content',
  statusBarBackgroundColor,
  rightContent,
  leftContent,
}) => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const [searchExpanded, setSearchExpanded] = useState(false);
  const [headerExpanded, setHeaderExpanded] = useState(expanded);

  const searchAnimation = useRef(new Animated.Value(0)).current;
  const expandAnimation = useRef(new Animated.Value(expanded ? 1 : 0)).current;
  const shadowAnimation = useRef(new Animated.Value(showShadow ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(expandAnimation, {
      toValue: headerExpanded ? 1 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [headerExpanded]);

  useEffect(() => {
    Animated.timing(shadowAnimation, {
      toValue: showShadow ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [showShadow]);

  // Handle back press
  const handleBackPress = () => {
    if (onBackPress) {
      onBackPress();
    } else if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  // Handle search toggle
  const toggleSearch = () => {
    const newExpanded = !searchExpanded;
    setSearchExpanded(newExpanded);

    Animated.timing(searchAnimation, {
      toValue: newExpanded ? 1 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
  };

  // Handle header expand
  const toggleExpand = () => {
    const newExpanded = !headerExpanded;
    setHeaderExpanded(newExpanded);
    onExpandToggle?.(newExpanded);
  };

  // Get variant styles
  const getVariantStyles = () => {
    switch (variant) {
      case 'transparent':
        return {
          backgroundColor: 'transparent',
          borderBottomWidth: 0,
        };
      case 'colored':
        return {
          backgroundColor: backgroundColor || COLORS.primary,
          borderBottomWidth: 0,
        };
      case 'gradient':
        return {
          backgroundColor: backgroundColor || COLORS.gradientStart,
          borderBottomWidth: 0,
        };
      case 'minimal':
        return {
          backgroundColor: 'transparent',
          borderBottomWidth: 0,
          paddingHorizontal: 0,
        };
      case 'default':
      default:
        return {
          backgroundColor: backgroundColor || COLORS.white,
          borderBottomWidth: 1,
          borderBottomColor: COLORS.border,
        };
    }
  };

  // Get size styles
  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return {
          minHeight: 50,
          paddingVertical: 8,
        };
      case 'large':
        return {
          minHeight: 70,
          paddingVertical: 16,
        };
      case 'medium':
      default:
        return {
          minHeight: 60,
          paddingVertical: 12,
        };
    }
  };

  // Get text color
  const getTextColor = () => {
    if (textColor) return textColor;

    switch (variant) {
      case 'colored':
      case 'gradient':
        return COLORS.white;
      case 'transparent':
      case 'minimal':
        return COLORS.textPrimary;
      case 'default':
      default:
        return COLORS.textPrimary;
    }
  };

  const variantStyles = getVariantStyles();
  const sizeStyles = getSizeStyles();
  const currentTextColor = getTextColor();

  // Render left section
  const renderLeftSection = () => {
    if (customLeft) {
      return customLeft;
    }

    if (leftContent) {
      return (
        <View style={styles.leftSection}>
          {leftContent}
        </View>
      );
    }

    return (
      <View style={styles.leftSection}>
        {showBackButton && (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleBackPress}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Icon
              name={backButtonIcon}
              size={24}
              color={currentTextColor}
            />
          </TouchableOpacity>
        )}
      </View>
    );
  };

  // Render center section
  const renderCenterSection = () => {
    if (customCenter) {
      return customCenter;
    }

    if (searchExpanded) {
      return (
        <Animated.View
          style={[
            styles.searchContainer,
            {
              width: searchAnimation.interpolate({
                inputRange: [0, 1],
                outputRange: [0, screenWidth - 120],
              }),
              opacity: searchAnimation,
            },
          ]}
        >
          <SearchBar
            value={searchValue}
            onChangeText={onSearchChange}
            onSubmit={onSearchSubmit}
            placeholder={searchPlaceholder}
            size="small"
            autoFocus
            onCancel={toggleSearch}
          />
        </Animated.View>
      );
    }

    return (
      <View style={[styles.centerSection, !centerTitle && styles.leftAlign]}>
        {title && (
          <Text
            style={[
              styles.title,
              { color: currentTextColor },
              titleStyle,
            ]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {title}
          </Text>
        )}
        {subtitle && (
          <Text
            style={[
              styles.subtitle,
              { color: currentTextColor, opacity: 0.8 },
              subtitleStyle,
            ]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {subtitle}
          </Text>
        )}
      </View>
    );
  };

  // Render right section
  const renderRightSection = () => {
    if (customRight) {
      return customRight;
    }

    if (rightContent) {
      return (
        <View style={styles.rightSection}>
          {rightContent}
        </View>
      );
    }

    return (
      <View style={styles.rightSection}>
        {/* Search Button */}
        {showSearch && !searchExpanded && (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={toggleSearch}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Icon name="search" size={24} color={currentTextColor} />
          </TouchableOpacity>
        )}

        {/* Notifications */}
        {showNotifications && (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={onNotificationPress}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Icon name="notifications" size={24} color={currentTextColor} />
            {notificationCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {notificationCount > 99 ? '99+' : notificationCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        )}

        {/* Custom Actions */}
        {actions.map((action, index) => (
          <TouchableOpacity
            key={action.id || index}
            style={[
              styles.actionButton,
              action.disabled && styles.disabledAction,
            ]}
            onPress={action.onPress}
            disabled={action.disabled}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Icon
              name={action.icon}
              size={24}
              color={action.color || currentTextColor}
            />
            {action.badge && action.badge > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {action.badge > 99 ? '99+' : action.badge}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ))}

        {/* Expand Button */}
        {expandable && (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={toggleExpand}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Animated.View
              style={{
                transform: [{
                  rotate: expandAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', '180deg'],
                  }),
                }],
              }}
            >
              <Icon
                name="expand-more"
                size={24}
                color={currentTextColor}
              />
            </Animated.View>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  // Render expanded content
  const renderExpandedContent = () => {
    if (!expandable || !headerExpanded) {
      return null;
    }

    return (
      <Animated.View
        style={[
          styles.expandedContent,
          {
            height: expandAnimation.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 100],
            }),
            opacity: expandAnimation,
          },
        ]}
      >
        <Text style={[styles.expandedText, { color: currentTextColor }]}>
          محتوى إضافي يمكن إضافته هنا
        </Text>
      </Animated.View>
    );
  };

  const containerStyle = [
    styles.container,
    variantStyles,
    sizeStyles,
    position === 'fixed' && styles.fixed,
    position === 'sticky' && styles.sticky,
    style,
  ];

  const shadowStyle = {
    shadowOpacity: shadowAnimation.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 0.1],
    }),
    elevation: shadowAnimation.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 4],
    }),
  };

  return (
    <>
      {/* Status Bar */}
      <StatusBar
        barStyle={statusBarStyle}
        backgroundColor={statusBarBackgroundColor || variantStyles.backgroundColor}
        translucent={variant === 'transparent'}
      />

      {/* Header Container */}
      <SafeAreaView style={styles.safeArea}>
        <Animated.View style={[containerStyle, shadowStyle]}>
          {/* Main Header Content */}
          <View style={styles.header}>
            {renderLeftSection()}
            {renderCenterSection()}
            {renderRightSection()}
          </View>

          {/* Expanded Content */}
          {renderExpandedContent()}
        </Animated.View>
      </SafeAreaView>
    </>
  );
};

// Header Variants
export const TransparentHeader: React.FC<Omit<HeaderProps, 'variant'>> = (props) => (
  <Header {...props} variant="transparent" />
);

export const ColoredHeader: React.FC<Omit<HeaderProps, 'variant'>> = (props) => (
  <Header {...props} variant="colored" />
);

export const MinimalHeader: React.FC<Omit<HeaderProps, 'variant'>> = (props) => (
  <Header {...props} variant="minimal" />
);

export const SearchHeader: React.FC<HeaderProps> = (props) => (
  <Header {...props} showSearch centerTitle={false} />
);

// Custom Hook for Header State
export const useHeader = () => {
  const [title, setTitle] = useState<string>('');
  const [subtitle, setSubtitle] = useState<string>('');
  const [actions, setActions] = useState<HeaderAction[]>([]);
  const [showBackButton, setShowBackButton] = useState(false);

  const updateHeader = (options: Partial<HeaderProps>) => {
    if (options.title !== undefined) setTitle(options.title);
    if (options.subtitle !== undefined) setSubtitle(options.subtitle);
    if (options.actions !== undefined) setActions(options.actions);
    if (options.showBackButton !== undefined) setShowBackButton(options.showBackButton);
  };

  const addAction = (action: HeaderAction) => {
    setActions(prev => [...prev, action]);
  };

  const removeAction = (actionId: string) => {
    setActions(prev => prev.filter(action => action.id !== actionId));
  };

  const clearActions = () => {
    setActions([]);
  };

  return {
    title,
    subtitle,
    actions,
    showBackButton,
    updateHeader,
    addAction,
    removeAction,
    clearActions,
    setTitle,
    setSubtitle,
  };
};

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: 'transparent',
  },

  container: {
    shadowColor: COLORS.black,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowRadius: 4,
  },

  fixed: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
  },

  sticky: {
    zIndex: 100,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },

  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 0.2,
    justifyContent: 'flex-start',
  },

  centerSection: {
    flex: 0.6,
    alignItems: 'center',
    justifyContent: 'center',
  },

  leftAlign: {
    alignItems: 'flex-start',
  },

  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 0.2,
    justifyContent: 'flex-end',
  },

  title: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },

  subtitle: {
    fontSize: 12,
    marginTop: 2,
    textAlign: 'center',
  },

  actionButton: {
    padding: 8,
    marginHorizontal: 4,
    borderRadius: 20,
    position: 'relative',
  },

  disabledAction: {
    opacity: 0.5,
  },

  badge: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: COLORS.error,
    borderRadius: 10,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.white,
  },

  badgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
  },

  searchContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  expandedContent: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    overflow: 'hidden',
  },

  expandedText: {
    fontSize: 14,
    textAlign: 'center',
  },
});

export default Header;
