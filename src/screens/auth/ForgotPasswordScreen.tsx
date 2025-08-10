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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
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

interface ForgotPasswordFormData {
  email: string;
  otp: string;
  newPassword: string;
  confirmPassword: string;
}

interface ForgotPasswordErrors {
  email?: string;
  otp?: string;
  newPassword?: string;
  confirmPassword?: string;
  general?: string;
}

type ForgotPasswordStep = 'email' | 'otp' | 'reset';

const ForgotPasswordScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const {
    resetPassword,
    confirmPasswordReset,
    isResettingPassword,
    error,
    clearError
  } = useAuth();
  const { addNotification } = useUI();

  // حالات النموذج
  const [formData, setFormData] = useState<ForgotPasswordFormData>({
    email: (route.params as any)?.email || '',
    otp: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [errors, setErrors] = useState<ForgotPasswordErrors>({});
  const [currentStep, setCurrentStep] = useState<ForgotPasswordStep>('email');
  const [otpTimer, setOtpTimer] = useState(0);
  const [canResendOtp, setCanResendOtp] = useState(false);
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [resetToken, setResetToken] = useState<string>('');

  // المراجع للأنيميشن
  const containerAnimation = useRef(new Animated.Value(0)).current;
  const stepAnimation = useRef(new Animated.Value(0)).current;
  const timerAnimation = useRef(new Animated.Value(1)).current;

  // مراجع المدخلات
  const emailInputRef = useRef<any>(null);
  const otpInputRefs = useRef<any[]>([]);
  const newPasswordInputRef = useRef<any>(null);
  const confirmPasswordInputRef = useRef<any>(null);

  // تأثيرات الأنيميشن عند تحميل الشاشة
  useEffect(() => {
    startIntroAnimation();
    clearError();
  }, []);

  // إدارة مؤقت OTP
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer(prev => {
          if (prev <= 1) {
            setCanResendOtp(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [otpTimer]);

  // معالجة الأخطاء
  useEffect(() => {
    if (error) {
      setErrors({ general: error });
      addNotification({
        type: 'error',
        title: 'خطأ',
        message: error,
      });
    }
  }, [error]);

  // تشغيل أنيميشن البداية
  const startIntroAnimation = () => {
    Animated.sequence([
      Animated.timing(containerAnimation, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(stepAnimation, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  };

  // تحديث حقول النموذج
  const updateFormData = (field: keyof ForgotPasswordFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));

    // مسح الخطأ عند البدء في الكتابة
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
    if (errors.general) {
      setErrors(prev => ({ ...prev, general: undefined }));
    }
  };

  // التحقق من صحة البريد الإلكتروني
  const validateEmailStep = (): boolean => {
    const newErrors: ForgotPasswordErrors = {};

    const emailValidation = validateEmail(formData.email);
    if (!emailValidation.isValid) {
      newErrors.email = emailValidation.error;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // التحقق من صحة OTP
  const validateOtpStep = (): boolean => {
    const newErrors: ForgotPasswordErrors = {};

    if (!formData.otp || formData.otp.length !== 6) {
      newErrors.otp = 'رمز التحقق يجب أن يكون 6 أرقام';
    } else if (!/^\d{6}$/.test(formData.otp)) {
      newErrors.otp = 'رمز التحقق يجب أن يحتوي على أرقام فقط';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // التحقق من صحة كلمة المرور الجديدة
  const validateResetStep = (): boolean => {
    const newErrors: ForgotPasswordErrors = {};

    const passwordValidation = validatePassword(formData.newPassword);
    if (!passwordValidation.isValid) {
      newErrors.newPassword = passwordValidation.error;
    }

    if (formData.newPassword !== formData.confirmPassword) {
      newErrors.confirmPassword = 'كلمات المرور غير متطابقة';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // إرسال البريد الإلكتروني لاستعادة كلمة المرور
  const handleSendResetEmail = async () => {
    if (!validateEmailStep()) return;

    try {
      const success = await resetPassword(formData.email);

      if (success) {
        setCurrentStep('otp');
        setIsOtpSent(true);
        setOtpTimer(300); // 5 دقائق
        setCanResendOtp(false);

        addNotification({
          type: 'success',
          title: 'تم الإرسال',
          message: 'تم إرسال رمز التحقق إلى بريدك الإلكتروني',
        });
      }
    } catch (error) {
      console.error('Send reset email error:', error);
    }
  };

  // إعادة إرسال OTP
  const handleResendOtp = async () => {
    if (!canResendOtp) return;

    try {
      const success = await resetPassword(formData.email);

      if (success) {
        setOtpTimer(300); // 5 دقائق
        setCanResendOtp(false);

        addNotification({
          type: 'info',
          title: 'تم إعادة الإرسال',
          message: 'تم إرسال رمز تحقق جديد',
        });
      }
    } catch (error) {
      console.error('Resend OTP error:', error);
    }
  };

  // التحقق من OTP
  const handleVerifyOtp = async () => {
    if (!validateOtpStep()) return;

    // في التطبيق الحقيقي، ستحتاج للتحقق من OTP مع الخادم
    // هنا سنفترض أن OTP صحيح إذا كان "123456"
    if (formData.otp === '123456') {
      setCurrentStep('reset');
      setResetToken('mock_reset_token_' + Date.now());

      addNotification({
        type: 'success',
        title: 'تم التحقق',
        message: 'رمز التحقق صحيح، يمكنك الآن تعيين كلمة مرور جديدة',
      });
    } else {
      setErrors({ otp: 'رمز التحقق غير صحيح' });
      addNotification({
        type: 'error',
        title: 'رمز خاطئ',
        message: 'رمز التحقق غير صحيح، يرجى المحاولة مرة أخرى',
      });
    }
  };

  // إعادة تعيين كلمة المرور
  const handleResetPassword = async () => {
    if (!validateResetStep()) return;

    try {
      const success = await confirmPasswordReset(resetToken, formData.newPassword);

      if (success) {
        addNotification({
          type: 'success',
          title: 'تم بنجاح',
          message: 'تم تعيين كلمة المرور الجديدة بنجاح',
        });

        // العودة لشاشة تسجيل الدخول
        navigation.navigate('Login' as never);
      }
    } catch (error) {
      console.error('Reset password error:', error);
    }
  };

  // معالجة إدخال OTP
  const handleOtpChange = (value: string, index: number) => {
    if (!/^\d*$/.test(value)) return; // أرقام فقط

    const newOtp = formData.otp.split('');
    newOtp[index] = value;

    const otpString = newOtp.join('').slice(0, 6);
    updateFormData('otp', otpString);

    // الانتقال للحقل التالي تلقائياً
    if (value && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  // معالجة حذف OTP
  const handleOtpKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !formData.otp[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  // تنسيق وقت المؤقت
  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // عرض رسالة الخطأ العامة
  const renderErrorMessage = () => {
    if (!errors.general) return null;

    return (
      <View style={styles.errorContainer}>
        <Icon name="error-outline" size={20} color={COLORS.error} />
        <Text style={styles.errorText}>{errors.general}</Text>
      </View>
    );
  };

  // عرض مؤشر الخطوات
  const renderStepIndicator = () => (
    <View style={styles.stepIndicatorContainer}>
      <View style={styles.stepIndicator}>
        <View style={[
          styles.stepDot,
          currentStep !== 'email' && styles.stepDotCompleted
        ]}>
          {currentStep !== 'email' ? (
            <Icon name="check" size={12} color={COLORS.white} />
          ) : (
            <Text style={styles.stepNumber}>1</Text>
          )}
        </View>
        <Text style={styles.stepLabel}>البريد الإلكتروني</Text>
      </View>

      <View style={[styles.stepLine, currentStep !== 'email' && styles.stepLineActive]} />

      <View style={styles.stepIndicator}>
        <View style={[
          styles.stepDot,
          currentStep === 'otp' && styles.stepDotActive,
          currentStep === 'reset' && styles.stepDotCompleted
        ]}>
          {currentStep === 'reset' ? (
            <Icon name="check" size={12} color={COLORS.white} />
          ) : (
            <Text style={styles.stepNumber}>2</Text>
          )}
        </View>
        <Text style={styles.stepLabel}>رمز التحقق</Text>
      </View>

      <View style={[styles.stepLine, currentStep === 'reset' && styles.stepLineActive]} />

      <View style={styles.stepIndicator}>
        <View style={[
          styles.stepDot,
          currentStep === 'reset' && styles.stepDotActive
        ]}>
          <Text style={styles.stepNumber}>3</Text>
        </View>
        <Text style={styles.stepLabel}>كلمة مرور جديدة</Text>
      </View>
    </View>
  );

  // عرض خطوة البريد الإلكتروني
  const renderEmailStep = () => (
    <View>
      <View style={styles.iconContainer}>
        <Icon name="email" size={60} color={COLORS.primary} />
      </View>

      <Text style={styles.stepTitle}>استعادة كلمة المرور</Text>
      <Text style={styles.stepDescription}>
        أدخل بريدك الإلكتروني وسنرسل لك رمز التحقق لإعادة تعيين كلمة المرور
      </Text>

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
        returnKeyType="done"
        onSubmitEditing={handleSendResetEmail}
        clearable
        icon="email"
        required
        autoFocus
      />

      <CustomButton
        title="إرسال رمز التحقق"
        onPress={handleSendResetEmail}
        loading={isResettingPassword}
        disabled={isResettingPassword}
        variant="primary"
        size="large"
        fullWidth
        style={styles.actionButton}
        icon="send"
      />
    </View>
  );

  // عرض خطوة OTP
  const renderOtpStep = () => (
    <View>
      <View style={styles.iconContainer}>
        <Icon name="security" size={60} color={COLORS.primary} />
      </View>

      <Text style={styles.stepTitle}>رمز التحقق</Text>
      <Text style={styles.stepDescription}>
        أدخل رمز التحقق المكون من 6 أرقام المرسل إلى{'\n'}
        <Text style={styles.emailHighlight}>{formData.email}</Text>
      </Text>

      <View style={styles.otpContainer}>
        {Array.from({ length: 6 }, (_, index) => (
          <CustomInput
            key={index}
            ref={(ref) => (otpInputRefs.current[index] = ref)}
            value={formData.otp[index] || ''}
            onChangeText={(value) => handleOtpChange(value, index)}
            onKeyPress={({ nativeEvent }) => handleOtpKeyPress(nativeEvent.key, index)}
            style={styles.otpInput}
            textAlign="center"
            keyboardType="numeric"
            maxLength={1}
            selectTextOnFocus
          />
        ))}
      </View>

      {errors.otp && (
        <Text style={styles.otpError}>{errors.otp}</Text>
      )}

      <View style={styles.timerContainer}>
        {otpTimer > 0 ? (
          <Text style={styles.timerText}>
            إعادة الإرسال خلال {formatTimer(otpTimer)}
          </Text>
        ) : (
          <TouchableOpacity onPress={handleResendOtp} disabled={!canResendOtp}>
            <Text style={[styles.resendText, !canResendOtp && styles.resendTextDisabled]}>
              إعادة إرسال رمز التحقق
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <CustomButton
        title="تحقق من الرمز"
        onPress={handleVerifyOtp}
        loading={isResettingPassword}
        disabled={isResettingPassword || formData.otp.length !== 6}
        variant="primary"
        size="large"
        fullWidth
        style={styles.actionButton}
        icon="verified-user"
      />
    </View>
  );

  // عرض خطوة إعادة تعيين كلمة المرور
  const renderResetStep = () => (
    <View>
      <View style={styles.iconContainer}>
        <Icon name="lock-reset" size={60} color={COLORS.success} />
      </View>

      <Text style={styles.stepTitle}>كلمة مرور جديدة</Text>
      <Text style={styles.stepDescription}>
        اختر كلمة مرور قوية جديدة لحسابك
      </Text>

      <CustomInput
        ref={newPasswordInputRef}
        label="كلمة المرور الجديدة"
        placeholder="أدخل كلمة المرور الجديدة"
        value={formData.newPassword}
        onChangeText={(text) => updateFormData('newPassword', text)}
        type="password"
        error={errors.newPassword}
        returnKeyType="next"
        onSubmitEditing={() => confirmPasswordInputRef.current?.focus()}
        icon="lock"
        required
        showStrengthIndicator
      />

      <CustomInput
        ref={confirmPasswordInputRef}
        label="تأكيد كلمة المرور"
        placeholder="أعد كتابة كلمة المرور"
        value={formData.confirmPassword}
        onChangeText={(text) => updateFormData('confirmPassword', text)}
        type="password"
        error={errors.confirmPassword}
        returnKeyType="done"
        onSubmitEditing={handleResetPassword}
        icon="lock-outline"
        required
      />

      <View style={styles.passwordTipsContainer}>
        <Text style={styles.passwordTipsTitle}>نصائح لكلمة مرور قوية:</Text>
        <View style={styles.passwordTip}>
          <Icon name="check-circle" size={16} color={COLORS.success} />
          <Text style={styles.passwordTipText}>على الأقل 8 أحرف</Text>
        </View>
        <View style={styles.passwordTip}>
          <Icon name="check-circle" size={16} color={COLORS.success} />
          <Text style={styles.passwordTipText}>تحتوي على أحرف كبيرة وصغيرة</Text>
        </View>
        <View style={styles.passwordTip}>
          <Icon name="check-circle" size={16} color={COLORS.success} />
          <Text style={styles.passwordTipText}>تحتوي على أرقام ورموز خاصة</Text>
        </View>
      </View>

      <CustomButton
        title="تعيين كلمة المرور"
        onPress={handleResetPassword}
        loading={isResettingPassword}
        disabled={isResettingPassword}
        variant="primary"
        size="large"
        fullWidth
        style={styles.actionButton}
        icon="check"
      />
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        {/* رأس الشاشة */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="arrow-back" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>
            {currentStep === 'email' && 'استعادة كلمة المرور'}
            {currentStep === 'otp' && 'رمز التحقق'}
            {currentStep === 'reset' && 'كلمة مرور جديدة'}
          </Text>
        </View>

        {renderStepIndicator()}

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View
            style={[
              styles.formContainer,
              {
                opacity: containerAnimation,
                transform: [{
                  translateY: containerAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: [30, 0],
                  }),
                }],
              },
            ]}
          >
            {renderErrorMessage()}

            {currentStep === 'email' && renderEmailStep()}
            {currentStep === 'otp' && renderOtpStep()}
            {currentStep === 'reset' && renderResetStep()}
          </Animated.View>
        </ScrollView>

        {/* رابط العودة لتسجيل الدخول */}
        <View style={styles.loginContainer}>
          <TouchableOpacity
            onPress={() => navigation.navigate('Login' as never)}
            style={styles.loginButton}
          >
            <Icon name="login" size={20} color={COLORS.primary} />
            <Text style={styles.loginText}>العودة لتسجيل الدخول</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* مؤشر التحميل العام */}
      {isResettingPassword && (
        <LoadingSpinner
          overlay
          fullScreen
          text={
            currentStep === 'email' ? 'جاري إرسال رمز التحقق...' :
            currentStep === 'otp' ? 'جاري التحقق من الرمز...' :
            'جاري تعيين كلمة المرور...'
          }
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

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  backButton: {
    padding: 8,
    marginRight: 12,
  },

  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    fontFamily: 'Cairo-SemiBold',
  },

  stepIndicatorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    paddingHorizontal: 20,
  },

  stepIndicator: {
    alignItems: 'center',
  },

  stepDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.gray200,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },

  stepDotActive: {
    backgroundColor: COLORS.primary,
  },

  stepDotCompleted: {
    backgroundColor: COLORS.success,
  },

  stepNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    fontFamily: 'Cairo-SemiBold',
  },

  stepLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    maxWidth: 80,
    fontFamily: 'Cairo-Regular',
  },

  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: COLORS.gray200,
    marginHorizontal: 8,
  },

  stepLineActive: {
    backgroundColor: COLORS.success,
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },

  formContainer: {
    backgroundColor: COLORS.white,
    borderRadius: THEME_CONFIG.borderRadius.lg,
    padding: 24,
    marginVertical: 16,
    shadowColor: COLORS.black,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },

  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.errorAlpha10,
    padding: 12,
    borderRadius: THEME_CONFIG.borderRadius.md,
    marginBottom: 20,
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

  iconContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },

  stepTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 12,
    fontFamily: 'Cairo-Bold',
  },

  stepDescription: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
    fontFamily: 'Cairo-Regular',
  },

  emailHighlight: {
    color: COLORS.primary,
    fontWeight: '600',
  },

  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 8,
  },

  otpInput: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '600',
  },

  otpError: {
    fontSize: 14,
    color: COLORS.error,
    textAlign: 'center',
    marginBottom: 16,
    fontFamily: 'Cairo-Regular',
  },

  timerContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },

  timerText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontFamily: 'Cairo-Regular',
  },

  resendText: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '500',
    textDecorationLine: 'underline',
    fontFamily: 'Cairo-Medium',
  },

  resendTextDisabled: {
    color: COLORS.textMuted,
    textDecorationLine: 'none',
  },

  passwordTipsContainer: {
    backgroundColor: COLORS.successAlpha10,
    padding: 16,
    borderRadius: THEME_CONFIG.borderRadius.md,
    marginBottom: 24,
  },

  passwordTipsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 12,
    fontFamily: 'Cairo-SemiBold',
  },

  passwordTip: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },

  passwordTipText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginLeft: 8,
    fontFamily: 'Cairo-Regular',
  },

  actionButton: {
    marginTop: 8,
  },

  loginContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  loginButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },

  loginText: {
    fontSize: 16,
    color: COLORS.primary,
    fontWeight: '500',
    marginLeft: 8,
    fontFamily: 'Cairo-Medium',
  },
});

export default ForgotPasswordScreen;
