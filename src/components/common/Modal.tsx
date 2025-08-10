import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal as RNModal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Animated,
  Dimensions,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  BackHandler,
  ViewStyle,
  TextStyle,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { COLORS, THEME_CONFIG } from '../../utils/theme/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface ModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  size?: 'small' | 'medium' | 'large' | 'fullscreen' | 'auto';
  position?: 'center' | 'bottom' | 'top' | 'left' | 'right';
  animationType?: 'fade' | 'slide' | 'scale' | 'bounce' | 'slideUp' | 'slideDown';
  backdropClosable?: boolean;
  showCloseButton?: boolean;
  closeButtonPosition?: 'header' | 'outside' | 'floating';
  backdrop?: 'blur' | 'dark' | 'light' | 'transparent';
  statusBarTranslucent?: boolean;
  avoidKeyboard?: boolean;
  scrollable?: boolean;
  persistent?: boolean;
  customHeader?: React.ReactNode;
  customFooter?: React.ReactNode;
  headerStyle?: ViewStyle;
  contentStyle?: ViewStyle;
  footerStyle?: ViewStyle;
  titleStyle?: TextStyle;
  subtitleStyle?: TextStyle;
  onShow?: () => void;
  onHide?: () => void;
  onBackPress?: () => boolean;
  maxHeight?: number;
  minHeight?: number;
  borderRadius?: number;
  shadow?: boolean;
  gestureEnabled?: boolean;
  swipeDirection?: 'up' | 'down' | 'left' | 'right';
  swipeThreshold?: number;
}

interface ModalRef {
  show: () => void;
  hide: () => void;
  toggle: () => void;
}

const Modal = React.forwardRef<ModalRef, ModalProps>(({
  visible,
  onClose,
  title,
  subtitle,
  children,
  size = 'medium',
  position = 'center',
  animationType = 'fade',
  backdropClosable = true,
  showCloseButton = true,
  closeButtonPosition = 'header',
  backdrop = 'dark',
  statusBarTranslucent = true,
  avoidKeyboard = true,
  scrollable = false,
  persistent = false,
  customHeader,
  customFooter,
  headerStyle,
  contentStyle,
  footerStyle,
  titleStyle,
  subtitleStyle,
  onShow,
  onHide,
  onBackPress,
  maxHeight,
  minHeight,
  borderRadius,
  shadow = true,
  gestureEnabled = false,
  swipeDirection = 'down',
  swipeThreshold = 100,
}, ref) => {
  const [modalVisible, setModalVisible] = useState(visible);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const insets = useSafeAreaInsets();
  const animationValue = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.8)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const panGesture = useRef({ x: 0, y: 0 }).current;

  // Expose methods through ref
  React.useImperativeHandle(ref, () => ({
    show: () => setModalVisible(true),
    hide: () => handleClose(),
    toggle: () => setModalVisible(!modalVisible),
  }));

  // Handle back press
  useEffect(() => {
    if (modalVisible && Platform.OS === 'android') {
      const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
        if (onBackPress) {
          return onBackPress();
        }
        if (!persistent) {
          handleClose();
          return true;
        }
        return false;
      });

      return () => backHandler.remove();
    }
  }, [modalVisible, persistent, onBackPress]);

  // Handle keyboard
  useEffect(() => {
    if (avoidKeyboard && Platform.OS === 'ios') {
      const keyboardWillShow = (event: any) => {
        setKeyboardHeight(event.endCoordinates.height);
      };

      const keyboardWillHide = () => {
        setKeyboardHeight(0);
      };

      const showSubscription = Keyboard.addListener('keyboardWillShow', keyboardWillShow);
      const hideSubscription = Keyboard.addListener('keyboardWillHide', keyboardWillHide);

      return () => {
        showSubscription?.remove();
        hideSubscription?.remove();
      };
    }
  }, [avoidKeyboard]);

  // Animation effects
  useEffect(() => {
    if (visible) {
      setModalVisible(true);
      onShow?.();
      showAnimation();
    } else {
      hideAnimation();
    }
  }, [visible]);

  const showAnimation = useCallback(() => {
    const animations = [];

    // Backdrop animation
    animations.push(
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      })
    );

    // Content animation based on type
    switch (animationType) {
      case 'fade':
        animations.push(
          Animated.timing(animationValue, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          })
        );
        break;

      case 'scale':
        animations.push(
          Animated.spring(scale, {
            toValue: 1,
            tension: 100,
            friction: 8,
            useNativeDriver: true,
          })
        );
        break;

      case 'slide':
      case 'slideUp':
        translateY.setValue(position === 'bottom' ? screenHeight : -screenHeight);
        animations.push(
          Animated.spring(translateY, {
            toValue: 0,
            tension: 100,
            friction: 8,
            useNativeDriver: true,
          })
        );
        break;

      case 'slideDown':
        translateY.setValue(-screenHeight);
        animations.push(
          Animated.spring(translateY, {
            toValue: 0,
            tension: 100,
            friction: 8,
            useNativeDriver: true,
          })
        );
        break;

      case 'bounce':
        animations.push(
          Animated.sequence([
            Animated.spring(scale, {
              toValue: 1.1,
              tension: 100,
              friction: 8,
              useNativeDriver: true,
            }),
            Animated.spring(scale, {
              toValue: 1,
              tension: 100,
              friction: 8,
              useNativeDriver: true,
            }),
          ])
        );
        break;
    }

    Animated.parallel(animations).start();
  }, [animationType, position]);

  const hideAnimation = useCallback(() => {
    const animations = [];

    // Backdrop animation
    animations.push(
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      })
    );

    // Content animation
    switch (animationType) {
      case 'fade':
        animations.push(
          Animated.timing(animationValue, {
            toValue: 0,
            duration: 250,
            useNativeDriver: true,
          })
        );
        break;

      case 'scale':
      case 'bounce':
        animations.push(
          Animated.timing(scale, {
            toValue: 0.8,
            duration: 250,
            useNativeDriver: true,
          })
        );
        break;

      case 'slide':
      case 'slideUp':
      case 'slideDown':
        animations.push(
          Animated.timing(translateY, {
            toValue: position === 'bottom' ? screenHeight : -screenHeight,
            duration: 250,
            useNativeDriver: true,
          })
        );
        break;
    }

    Animated.parallel(animations).start(() => {
      setModalVisible(false);
      onHide?.();
      resetAnimations();
    });
  }, [animationType, position]);

  const resetAnimations = () => {
    animationValue.setValue(0);
    translateY.setValue(0);
    translateX.setValue(0);
    scale.setValue(0.8);
    backdropOpacity.setValue(0);
  };

  const handleClose = () => {
    if (!persistent) {
      onClose();
    }
  };

  const handleBackdropPress = () => {
    if (backdropClosable) {
      handleClose();
    }
  };

  // Get size styles
  const getSizeStyles = () => {
    const baseWidth = screenWidth - 40;
    const baseHeight = screenHeight - 100;

    switch (size) {
      case 'small':
        return {
          width: Math.min(300, baseWidth),
          maxHeight: Math.min(400, baseHeight),
        };
      case 'medium':
        return {
          width: Math.min(400, baseWidth),
          maxHeight: Math.min(600, baseHeight),
        };
      case 'large':
        return {
          width: Math.min(600, baseWidth),
          maxHeight: Math.min(800, baseHeight),
        };
      case 'fullscreen':
        return {
          width: screenWidth,
          height: screenHeight,
          maxHeight: screenHeight,
        };
      case 'auto':
      default:
        return {
          width: 'auto' as const,
          maxHeight: baseHeight,
        };
    }
  };

  // Get position styles
  const getPositionStyles = () => {
    switch (position) {
      case 'top':
        return {
          justifyContent: 'flex-start' as const,
          paddingTop: insets.top + 20,
        };
      case 'bottom':
        return {
          justifyContent: 'flex-end' as const,
          paddingBottom: insets.bottom + 20,
        };
      case 'left':
        return {
          justifyContent: 'center' as const,
          alignItems: 'flex-start' as const,
          paddingLeft: 20,
        };
      case 'right':
        return {
          justifyContent: 'center' as const,
          alignItems: 'flex-end' as const,
          paddingRight: 20,
        };
      case 'center':
      default:
        return {
          justifyContent: 'center' as const,
          alignItems: 'center' as const,
        };
    }
  };

  // Get backdrop styles
  const getBackdropStyles = () => {
    switch (backdrop) {
      case 'blur':
        return {
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
        };
      case 'light':
        return {
          backgroundColor: 'rgba(255, 255, 255, 0.8)',
        };
      case 'transparent':
        return {
          backgroundColor: 'transparent',
        };
      case 'dark':
      default:
        return {
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
        };
    }
  };

  // Get animation transform
  const getAnimationTransform = () => {
    const transforms = [];

    if (animationType === 'fade') {
      transforms.push({ opacity: animationValue });
    }

    if (animationType === 'scale' || animationType === 'bounce') {
      transforms.push({ scale });
    }

    if (animationType === 'slide' || animationType === 'slideUp' || animationType === 'slideDown') {
      transforms.push({ translateY });
    }

    return transforms;
  };

  const sizeStyles = getSizeStyles();
  const positionStyles = getPositionStyles();
  const backdropStyles = getBackdropStyles();
  const animationTransforms = getAnimationTransform();

  const modalContentStyle = [
    styles.modalContent,
    sizeStyles,
    {
      borderRadius: borderRadius || THEME_CONFIG.borderRadius.lg,
      minHeight: minHeight,
      maxHeight: maxHeight || sizeStyles.maxHeight,
      marginBottom: avoidKeyboard ? keyboardHeight : 0,
    },
    shadow && styles.shadow,
    size === 'fullscreen' && styles.fullscreenContent,
    contentStyle,
  ];

  const renderHeader = () => {
    if (customHeader) {
      return customHeader;
    }

    if (!title && !showCloseButton) {
      return null;
    }

    return (
      <View style={[styles.header, headerStyle]}>
        <View style={styles.headerContent}>
          {title && (
            <View style={styles.titleContainer}>
              <Text style={[styles.title, titleStyle]}>{title}</Text>
              {subtitle && (
                <Text style={[styles.subtitle, subtitleStyle]}>{subtitle}</Text>
              )}
            </View>
          )}

          {showCloseButton && closeButtonPosition === 'header' && (
            <TouchableOpacity
              style={styles.closeButton}
              onPress={handleClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Icon name="close" size={24} color={COLORS.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  const renderContent = () => {
    const content = scrollable ? (
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    ) : (
      <View style={styles.content}>
        {children}
      </View>
    );

    return content;
  };

  const renderFooter = () => {
    if (!customFooter) {
      return null;
    }

    return (
      <View style={[styles.footer, footerStyle]}>
        {customFooter}
      </View>
    );
  };

  const renderCloseButton = () => {
    if (!showCloseButton || closeButtonPosition === 'header') {
      return null;
    }

    const buttonStyle = closeButtonPosition === 'floating'
      ? styles.floatingCloseButton
      : styles.outsideCloseButton;

    return (
      <TouchableOpacity
        style={buttonStyle}
        onPress={handleClose}
        hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
      >
        <Icon
          name="close"
          size={closeButtonPosition === 'floating' ? 20 : 28}
          color={closeButtonPosition === 'floating' ? COLORS.white : COLORS.textSecondary}
        />
      </TouchableOpacity>
    );
  };

  if (!modalVisible) {
    return null;
  }

  const KeyboardAvoidingComponent = avoidKeyboard ? KeyboardAvoidingView : View;

  return (
    <RNModal
      transparent
      visible={modalVisible}
      statusBarTranslucent={statusBarTranslucent}
      animationType="none"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingComponent
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        {/* Backdrop */}
        <TouchableWithoutFeedback onPress={handleBackdropPress}>
          <Animated.View
            style={[
              styles.backdrop,
              backdropStyles,
              { opacity: backdropOpacity },
              positionStyles,
            ]}
          >
            <TouchableWithoutFeedback>
              <Animated.View
                style={[
                  modalContentStyle,
                  { transform: animationTransforms },
                ]}
              >
                {renderHeader()}
                {renderContent()}
                {renderFooter()}
              </Animated.View>
            </TouchableWithoutFeedback>
          </Animated.View>
        </TouchableWithoutFeedback>

        {/* Close Button */}
        {renderCloseButton()}
      </KeyboardAvoidingComponent>
    </RNModal>
  );
});

// Modal Variants
export const AlertModal: React.FC<Omit<ModalProps, 'size' | 'position'>> = (props) => (
  <Modal {...props} size="small" position="center" animationType="scale" />
);

export const BottomModal: React.FC<Omit<ModalProps, 'position' | 'animationType'>> = (props) => (
  <Modal {...props} position="bottom" animationType="slideUp" />
);

export const FullscreenModal: React.FC<Omit<ModalProps, 'size'>> = (props) => (
  <Modal {...props} size="fullscreen" />
);

export const DrawerModal: React.FC<Omit<ModalProps, 'position' | 'animationType'>> = (props) => (
  <Modal {...props} position="left" animationType="slide" />
);

// Custom Hooks
export const useModal = () => {
  const [visible, setVisible] = useState(false);
  const [props, setProps] = useState<Partial<ModalProps>>({});

  const show = useCallback((modalProps?: Partial<ModalProps>) => {
    if (modalProps) {
      setProps(modalProps);
    }
    setVisible(true);
  }, []);

  const hide = useCallback(() => {
    setVisible(false);
  }, []);

  const toggle = useCallback(() => {
    setVisible(!visible);
  }, [visible]);

  return {
    visible,
    show,
    hide,
    toggle,
    props,
  };
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  backdrop: {
    flex: 1,
    padding: 20,
  },

  modalContent: {
    backgroundColor: COLORS.white,
    maxWidth: screenWidth - 40,
    overflow: 'hidden',
  },

  fullscreenContent: {
    margin: 0,
    borderRadius: 0,
    maxWidth: '100%',
    maxHeight: '100%',
  },

  shadow: {
    shadowColor: COLORS.black,
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 10,
  },

  header: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },

  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  titleContainer: {
    flex: 1,
    marginRight: 16,
  },

  title: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'right',
  },

  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
    textAlign: 'right',
  },

  closeButton: {
    padding: 4,
    borderRadius: 20,
    backgroundColor: COLORS.gray100,
  },

  content: {
    padding: 20,
  },

  scrollView: {
    maxHeight: screenHeight * 0.7,
  },

  scrollContent: {
    padding: 20,
  },

  footer: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    padding: 20,
  },

  outsideCloseButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.black,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },

  floatingCloseButton: {
    position: 'absolute',
    top: 20,
    right: 20,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.overlayDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

Modal.displayName = 'Modal';

export default Modal;
