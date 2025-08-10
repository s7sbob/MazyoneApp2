import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';

// استيراد المكونات والـ hooks
import {
  CustomInput,
  CustomButton,
  LoadingSpinner,
  Modal,
} from '../../components/common';
import { useAuth, useUI } from '../../store';
import { COLORS, THEME_CONFIG } from '../../utils/theme/colors';
import { validateEmail, validatePassword } from '../../utils/validation';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface LoginFormData {
  email: string;
  password: string;
  rememberMe: boolean;
}

interface LoginFormErrors {
  email?: string;
  password?: string;
  general?: string;
}

const LoginScreen: React.FC = () => {
  const navigation = useNavigation();
  const { login, isLoggingIn, loginError, clearLoginError, biometricEnabled, authenticateWithBiometric } = useAuth();
  const { addNotification } = useUI();

  // حالات النموذج
  const [formData, setFormData] = useState<LoginFormData>({
    email: '',
    password: '',
    rememberMe: false,
  });

  const [errors, setErrors] = useState<LoginFormErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [isBiometricModalVisible, setIsBiometricModalVisible] = useState(false);

  // المراجع للأنيميشن
  const logoAnimation = useRef(new Animated.Value(0)).current;
  const formAnimation = useRef(new Animated.Value(0)).current;
  const fadeAnimation = useRef(new Animated.Value(0)).current;

  // مراجع المدخلات
  const emailInputRef = useRef<any>(null);
  const passwordInputRef = useRef<any>(null);

  // تأثيرات الأنيميشن عند تحميل الشاشة
  useEffect(() => {
    startIntroAnimation();
    clearLoginError();
  }, []);

  // معالجة أخطاء تسجيل الدخول
  useEffect(() => {
    if (loginError) {
      setErrors({ general: loginError });
      addNotification({
        type: 'error',
        title: 'خطأ في تسجيل الدخول',
        message: loginError,
      });
    }
  }, [loginError]);

  // تشغيل أنيميشن البداية
  const startIntroAnimation = () => {
    Animated.sequence([
      Animated.timing(logoAnimation, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.timing(formAnimation, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnimation, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  };

  // تحديث حقول النموذج
  const updateFormData = (field: keyof LoginFormData, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));

    // مسح الخطأ عند البدء في الكتابة
    if (errors[field as keyof LoginFormErrors]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
    if (errors.general) {
      setErrors(prev => ({ ...prev, general: undefined }));
    }
  };

  // التحقق من صحة النموذج
  const validateForm = (): boolean => {
    const newErrors: LoginFormErrors = {};

    // التحقق من البريد الإلكتروني
    const emailValidation = validateEmail(formData.email);
    if (!emailValidation.isValid) {
      newErrors.email = emailValidation.error;
    }

    // التحقق من كلمة المرور
    if (!formData.password) {
      newErrors.password = 'كلمة المرور مطلوبة';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // معالجة تسجيل الدخول
  const handleLogin = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      const success = await login({
        email: formData.email,
        password: formData.password,
        rememberMe: formData.rememberMe,
      });

      if (success) {
        addNotification({
          type: 'success',
          title: 'أهلاً بك',
          message: 'تم تسجيل الدخول بنجاح',
        });

        // التنقل إلى الشاشة الرئيسية
        navigation.reset({
          index: 0,
          routes: [{ name: 'MainTabs' as never }],
        });
      }
    } catch (error) {
      console.error('Login error:', error);
    }
  };

  // معالجة تسجيل الدخول بالبصمة
  const handleBiometricLogin = async () => {
    if (!biometricEnabled) {
      Alert.alert(
        'البصمة غير مفعلة',
        'يرجى تفعيل البصمة من الإعدادات',
        [{ text: 'موافق' }]
      );
      return;
    }

    setIsBiometricModalVisible(true);

    try {
      const success = await authenticateWithBiometric();

      if (success) {
        addNotification({
          type: 'success',
          title: 'تم التحقق بنجاح',
          message: 'تم تسجيل الدخول بالبصمة',
        });

        navigation.reset({
          index: 0,
          routes: [{ name: 'MainTabs' as never }],
        });
      } else {
        addNotification({
          type: 'error',
          title: 'فشل التحقق',
          message: 'لم يتم التحقق من البصمة',
        });
      }
    } catch (error) {
      addNotification({
        type: 'error',
        title: 'خطأ في البصمة',
        message: 'حدث خطأ أثناء التحقق من البصمة',
      });
    } finally {
      setIsBiometricModalVisible(false);
    }
  };

  // الانتقال إلى شاشة التسجيل
  const navigateToRegister = () => {
    navigation.navigate('Register' as never);
  };

  // الانتقال إلى استعادة كلمة المرور
  const navigateToForgotPassword = () => {
    navigation.navigate('ForgotPassword' as never);
  };

  // عرض رسالة الخطأ العامة
  const renderErrorMessage = () => {
    if (!errors.general) return null;

    return (
      <Animated.View style={[styles.errorContainer, { opacity: fadeAnimation }]}>
        <Icon name="error-outline" size={20} color={COLORS.error} />
        <Text style={styles.errorText}>{errors.general}</Text>
      </Animated.View>
    );
  };

  // عرض خيارات تسجيل الدخول الاجتماعي
  const renderSocialLogin = () => (
    <Animated.View style={[styles.socialContainer, { opacity: fadeAnimation }]}>
      <View style={styles.dividerContainer}>
        <View style={styles.divider} />
        <Text style={styles.dividerText}>أو تسجيل الدخول بـ</Text>
        <View style={styles.divider} />
      </View>

      <View style={styles.socialButtons}>
        <TouchableOpacity style={[styles.socialButton, styles.googleButton]}>
          <Icon name="login" size={20} color={COLORS.white} />
          <Text style={styles.socialButtonText}>Google</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.socialButton, styles.appleButton]}>
          <Icon name="phone-iphone" size={20} color={COLORS.white} />
          <Text style={styles.socialButtonText}>Apple</Text>
        </TouchableOpacity>

        {biometricEnabled && (
          <TouchableOpacity
            style={[styles.socialButton, styles.biometricButton]}
            onPress={handleBiometricLogin}
          >
            <Icon name="fingerprint" size={20} color={COLORS.white} />
            <Text style={styles.socialButtonText}>البصمة</Text>
          </TouchableOpacity>
        )}
      </View>
    </Animated.View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />

      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* شعار التطبيق */}
          <Animated.View
            style={[
              styles.logoContainer,
              {
                opacity: logoAnimation,
                transform: [{
                  translateY: logoAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-50, 0],
                  }),
                }],
              },
            ]}
          >
            <View style={styles.logoBackground}>
              <Icon name="business-center" size={60} color={COLORS.primary} />
            </View>
            <Text style={styles.logoText}>مزيون</Text>
            <Text style={styles.logoSubtext}>بطاقتك الرقمية الذكية</Text>
          </Animated.View>

          {/* نموذج تسجيل الدخول */}
          <Animated.View
            style={[
              styles.formContainer,
              {
                opacity: formAnimation,
                transform: [{
                  translateY: formAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: [30, 0],
                  }),
                }],
              },
            ]}
          >
            <Text style={styles.welcomeText}>أهلاً بك مرة أخرى</Text>
            <Text style={styles.subtitleText}>
              سجل دخولك للمتابعة إلى حسابك
            </Text>

            {renderErrorMessage()}

            {/* حقل البريد الإلكتروني */}
            <CustomInput
              ref={emailInputRef}
              label="البريد الإلكتروني"
              placeholder="أدخل بريدك الإلكتروني"
              value={formData.email}
              onChangeText={(text) => updateFormData('email', text)}
              type="email"
              error={errors.email}
              keyboardType="email-address"
              autoCapitalize="none"
              returnKeyType="next"
              onSubmitEditing={() => passwordInputRef.current?.focus()}
              clearable
              icon="email"
            />

            {/* حقل كلمة المرور */}
            <CustomInput
              ref={passwordInputRef}
              label="كلمة المرور"
              placeholder="أدخل كلمة المرور"
              value={formData.password}
              onChangeText={(text) => updateFormData('password', text)}
              type="password"
              error={errors.password}
              returnKeyType="done"
              onSubmitEditing={handleLogin}
              icon="lock"
            />

            {/* خيارات إضافية */}
            <View style={styles.optionsContainer}>
              <TouchableOpacity
                style={styles.rememberMeContainer}
                onPress={() => updateFormData('rememberMe', !formData.rememberMe)}
              >
                <View style={[styles.checkbox, formData.rememberMe && styles.checkboxChecked]}>
                  {formData.rememberMe && (
                    <Icon name="check" size={16} color={COLORS.white} />
                  )}
                </View>
                <Text style={styles.rememberMeText}>تذكرني</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={navigateToForgotPassword}>
                <Text style={styles.forgotPasswordText}>نسيت كلمة المرور؟</Text>
              </TouchableOpacity>
            </View>

            {/* زر تسجيل الدخول */}
            <CustomButton
              title="تسجيل الدخول"
              onPress={handleLogin}
              loading={isLoggingIn}
              disabled={isLoggingIn}
              variant="primary"
              size="large"
              fullWidth
              style={styles.loginButton}
              icon="login"
            />

            {renderSocialLogin()}
          </Animated.View>

          {/* رابط التسجيل */}
          <Animated.View style={[styles.registerContainer, { opacity: fadeAnimation }]}>
            <Text style={styles.registerText}>ليس لديك حساب؟ </Text>
            <TouchableOpacity onPress={navigateToRegister}>
              <Text style={styles.registerLink}>سجل الآن</Text>
            </TouchableOpacity>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* نافذة التحقق من البصمة */}
      <Modal
        visible={isBiometricModalVisible}
        onClose={() => setIsBiometricModalVisible(false)}
        title="التحقق من الهوية"
        size="small"
        position="center"
        animationType="scale"
        backdropClosable={true}
      >
        <View style={styles.biometricModalContent}>
          <Icon name="fingerprint" size={80} color={COLORS.primary} />
          <Text style={styles.biometricTitle}>ضع إصبعك على المستشعر</Text>
          <Text style={styles.biometricSubtitle}>
            أو استخدم Face ID للمتابعة
          </Text>

          <CustomButton
            title="إلغاء"
            onPress={() => setIsBiometricModalVisible(false)}
            variant="outline"
            size="medium"
            style={styles.biometricCancelButton}
          />
        </View>
      </Modal>

      {/* مؤشر التحميل العام */}
      {isLoggingIn && (
        <LoadingSpinner
          overlay
          fullScreen
          text="جاري تسجيل الدخول..."
          color={COLORS.primary}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },

  keyboardAvoidingView: {
    flex: 1,
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 40,
  },

  logoContainer: {
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 40,
  },

  logoBackground: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.primaryAlpha10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: COLORS.primary,
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },

  logoText: {
    fontSize: 32,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
    fontFamily: 'Cairo-Bold',
  },

  logoSubtext: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontFamily: 'Cairo-Regular',
  },

  formContainer: {
    backgroundColor: COLORS.white,
    borderRadius: THEME_CONFIG.borderRadius.xl,
    padding: 24,
    marginBottom: 24,
    shadowColor: COLORS.black,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },

  welcomeText: {
    fontSize: 24,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 8,
    fontFamily: 'Cairo-SemiBold',
  },

  subtitleText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
    fontFamily: 'Cairo-Regular',
  },

  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.errorAlpha10,
    padding: 12,
    borderRadius: THEME_CONFIG.borderRadius.md,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.error,
  },

  errorText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.error,
    marginLeft: 8,
    fontFamily: 'Cairo-Regular',
  },

  optionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },

  rememberMeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: COLORS.border,
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },

  checkboxChecked: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },

  rememberMeText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontFamily: 'Cairo-Regular',
  },

  forgotPasswordText: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '500',
    fontFamily: 'Cairo-Medium',
  },

  loginButton: {
    marginBottom: 24,
  },

  socialContainer: {
    marginTop: 8,
  },

  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },

  divider: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },

  dividerText: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginHorizontal: 16,
    fontFamily: 'Cairo-Regular',
  },

  socialButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },

  socialButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: THEME_CONFIG.borderRadius.md,
    minHeight: 48,
  },

  googleButton: {
    backgroundColor: '#DB4437',
  },

  appleButton: {
    backgroundColor: '#000000',
  },

  biometricButton: {
    backgroundColor: COLORS.accent,
  },

  socialButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.white,
    marginLeft: 8,
    fontFamily: 'Cairo-Medium',
  },

  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
  },

  registerText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    fontFamily: 'Cairo-Regular',
  },

  registerLink: {
    fontSize: 16,
    color: COLORS.primary,
    fontWeight: '600',
    fontFamily: 'Cairo-SemiBold',
  },

  biometricModalContent: {
    alignItems: 'center',
    paddingVertical: 20,
  },

  biometricTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 8,
    fontFamily: 'Cairo-SemiBold',
  },

  biometricSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
    fontFamily: 'Cairo-Regular',
  },

  biometricCancelButton: {
    minWidth: 120,
  },
});

export default LoginScreen;
