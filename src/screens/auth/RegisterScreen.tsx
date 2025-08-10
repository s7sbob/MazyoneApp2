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
  Linking,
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
import {
  validateEmail,
  validatePassword,
  validatePhone,
  validateName,
  validateReferralCode
} from '../../utils/validation';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface RegisterFormData {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  referralCode: string;
  acceptTerms: boolean;
  acceptPrivacy: boolean;
  subscribeNewsletter: boolean;
}

interface RegisterFormErrors {
  name?: string;
  email?: string;
  phone?: string;
  password?: string;
  confirmPassword?: string;
  referralCode?: string;
  acceptTerms?: string;
  general?: string;
}

const RegisterScreen: React.FC = () => {
  const navigation = useNavigation();
  const { register, isRegistering, registerError, clearRegisterError } = useAuth();
  const { addNotification } = useUI();

  // حالات النموذج
  const [formData, setFormData] = useState<RegisterFormData>({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    referralCode: '',
    acceptTerms: false,
    acceptPrivacy: false,
    subscribeNewsletter: true,
  });

  const [errors, setErrors] = useState<RegisterFormErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [isTermsModalVisible, setIsTermsModalVisible] = useState(false);
  const [isPrivacyModalVisible, setIsPrivacyModalVisible] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);

  // المراجع للأنيميشن
  const headerAnimation = useRef(new Animated.Value(0)).current;
  const formAnimation = useRef(new Animated.Value(0)).current;
  const stepAnimation = useRef(new Animated.Value(0)).current;
  const progressAnimation = useRef(new Animated.Value(0)).current;

  // مراجع المدخلات
  const nameInputRef = useRef<any>(null);
  const emailInputRef = useRef<any>(null);
  const phoneInputRef = useRef<any>(null);
  const passwordInputRef = useRef<any>(null);
  const confirmPasswordInputRef = useRef<any>(null);
  const referralInputRef = useRef<any>(null);

  // تأثيرات الأنيميشن عند تحميل الشاشة
  useEffect(() => {
    startIntroAnimation();
    clearRegisterError();
  }, []);

  // معالجة أخطاء التسجيل
  useEffect(() => {
    if (registerError) {
      setErrors({ general: registerError });
      addNotification({
        type: 'error',
        title: 'خطأ في التسجيل',
        message: registerError,
      });
    }
  }, [registerError]);

  // تحديث قوة كلمة المرور
  useEffect(() => {
    if (formData.password) {
      const strength = calculatePasswordStrength(formData.password);
      setPasswordStrength(strength);
    } else {
      setPasswordStrength(0);
    }
  }, [formData.password]);

  // تحديث شريط التقدم
  useEffect(() => {
    Animated.timing(progressAnimation, {
      toValue: (currentStep / 3) * 100,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [currentStep]);

  // تشغيل أنيميشن البداية
  const startIntroAnimation = () => {
    Animated.sequence([
      Animated.timing(headerAnimation, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(formAnimation, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  };

  // حساب قوة كلمة المرور
  const calculatePasswordStrength = (password: string): number => {
    let strength = 0;

    // الطول
    if (password.length >= 8) strength += 20;
    if (password.length >= 12) strength += 10;

    // الأحرف الكبيرة
    if (/[A-Z]/.test(password)) strength += 20;

    // الأحرف الصغيرة
    if (/[a-z]/.test(password)) strength += 20;

    // الأرقام
    if (/\d/.test(password)) strength += 15;

    // الرموز الخاصة
    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) strength += 15;

    return Math.min(strength, 100);
  };

  // تحديث حقول النموذج
  const updateFormData = (field: keyof RegisterFormData, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));

    // مسح الخطأ عند البدء في الكتابة
    if (errors[field as keyof RegisterFormErrors]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
    if (errors.general) {
      setErrors(prev => ({ ...prev, general: undefined }));
    }
  };

  // التحقق من صحة الخطوة الحالية
  const validateCurrentStep = (): boolean => {
    const newErrors: RegisterFormErrors = {};

    if (currentStep === 1) {
      // التحقق من الاسم
      const nameValidation = validateName(formData.name);
      if (!nameValidation.isValid) {
        newErrors.name = nameValidation.error;
      }

      // التحقق من البريد الإلكتروني
      const emailValidation = validateEmail(formData.email);
      if (!emailValidation.isValid) {
        newErrors.email = emailValidation.error;
      }

      // التحقق من رقم الهاتف
      const phoneValidation = validatePhone(formData.phone);
      if (!phoneValidation.isValid) {
        newErrors.phone = phoneValidation.error;
      }
    }

    if (currentStep === 2) {
      // التحقق من كلمة المرور
      const passwordValidation = validatePassword(formData.password);
      if (!passwordValidation.isValid) {
        newErrors.password = passwordValidation.error;
      }

      // التحقق من تأكيد كلمة المرور
      if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = 'كلمات المرور غير متطابقة';
      }

      // التحقق من كود الإحالة (اختياري)
      if (formData.referralCode) {
        const referralValidation = validateReferralCode(formData.referralCode);
        if (!referralValidation.isValid) {
          newErrors.referralCode = referralValidation.error;
        }
      }
    }

    if (currentStep === 3) {
      // التحقق من قبول الشروط
      if (!formData.acceptTerms) {
        newErrors.acceptTerms = 'يجب قبول شروط الاستخدام';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // الانتقال للخطوة التالية
  const goToNextStep = () => {
    if (validateCurrentStep() && currentStep < 3) {
      setCurrentStep(currentStep + 1);

      // أنيميشن الانتقال
      Animated.timing(stepAnimation, {
        toValue: currentStep,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  };

  // العودة للخطوة السابقة
  const goToPreviousStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);

      // أنيميشن الانتقال
      Animated.timing(stepAnimation, {
        toValue: currentStep - 2,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  };

  // معالجة التسجيل
  const handleRegister = async () => {
    if (!validateCurrentStep()) {
      return;
    }

    try {
      const success = await register({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        referralCode: formData.referralCode || undefined,
        acceptTerms: formData.acceptTerms,
        subscribeNewsletter: formData.subscribeNewsletter,
      });

      if (success) {
        addNotification({
          type: 'success',
          title: 'مرحباً بك!',
          message: 'تم إنشاء حسابك بنجاح',
        });

        // التنقل إلى شاشة التحقق من البريد الإلكتروني
        navigation.navigate('EmailVerification' as never, {
          email: formData.email,
        });
      }
    } catch (error) {
      console.error('Register error:', error);
    }
  };

  // فتح الروابط الخارجية
  const openURL = (url: string) => {
    Linking.openURL(url).catch(err => console.error('Failed to open URL:', err));
  };

  // عرض رسالة الخطأ العامة
  const renderErrorMessage = () => {
    if (!errors.general) return null;

    return (
      <Animated.View style={[styles.errorContainer, { opacity: formAnimation }]}>
        <Icon name="error-outline" size={20} color={COLORS.error} />
        <Text style={styles.errorText}>{errors.general}</Text>
      </Animated.View>
    );
  };

  // عرض شريط التقدم
  const renderProgressBar = () => (
    <View style={styles.progressContainer}>
      <View style={styles.progressBackground}>
        <Animated.View
          style={[
            styles.progressFill,
            {
              width: progressAnimation.interpolate({
                inputRange: [0, 100],
                outputRange: ['0%', '100%'],
              }),
            },
          ]}
        />
      </View>
      <Text style={styles.progressText}>
        الخطوة {currentStep} من 3
      </Text>
    </View>
  );

  // عرض مؤشر قوة كلمة المرور
  const renderPasswordStrength = () => {
    if (!formData.password) return null;

    const getStrengthColor = () => {
      if (passwordStrength < 30) return COLORS.error;
      if (passwordStrength < 60) return COLORS.warning;
      if (passwordStrength < 80) return COLORS.info;
      return COLORS.success;
    };

    const getStrengthText = () => {
      if (passwordStrength < 30) return 'ضعيفة';
      if (passwordStrength < 60) return 'متوسطة';
      if (passwordStrength < 80) return 'جيدة';
      return 'قوية';
    };

    return (
      <View style={styles.passwordStrengthContainer}>
        <View style={styles.strengthBar}>
          <View
            style={[
              styles.strengthFill,
              {
                width: `${passwordStrength}%`,
                backgroundColor: getStrengthColor(),
              },
            ]}
          />
        </View>
        <Text style={[styles.strengthText, { color: getStrengthColor() }]}>
          {getStrengthText()}
        </Text>
      </View>
    );
  };

  // عرض الخطوة الأولى - البيانات الأساسية
  const renderStep1 = () => (
    <View>
      <Text style={styles.stepTitle}>البيانات الأساسية</Text>
      <Text style={styles.stepDescription}>
        أدخل بياناتك الشخصية لإنشاء حسابك
      </Text>

      <CustomInput
        ref={nameInputRef}
        label="الاسم الكامل"
        placeholder="أدخل اسمك الكامل"
        value={formData.name}
        onChangeText={(text) => updateFormData('name', text)}
        error={errors.name}
        returnKeyType="next"
        onSubmitEditing={() => emailInputRef.current?.focus()}
        clearable
        icon="person"
        required
      />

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
        onSubmitEditing={() => phoneInputRef.current?.focus()}
        clearable
        icon="email"
        required
      />

      <CustomInput
        ref={phoneInputRef}
        label="رقم الهاتف"
        placeholder="05XXXXXXXX"
        value={formData.phone}
        onChangeText={(text) => updateFormData('phone', text)}
        type="phone"
        error={errors.phone}
        keyboardType="phone-pad"
        returnKeyType="done"
        clearable
        icon="phone"
        required
        prefix="+966"
      />
    </View>
  );

  // عرض الخطوة الثانية - كلمة المرور والإحالة
  const renderStep2 = () => (
    <View>
      <Text style={styles.stepTitle}>كلمة المرور والإحالة</Text>
      <Text style={styles.stepDescription}>
        اختر كلمة مرور قوية وأدخل كود الإحالة إن وجد
      </Text>

      <CustomInput
        ref={passwordInputRef}
        label="كلمة المرور"
        placeholder="أدخل كلمة مرور قوية"
        value={formData.password}
        onChangeText={(text) => updateFormData('password', text)}
        type="password"
        error={errors.password}
        returnKeyType="next"
        onSubmitEditing={() => confirmPasswordInputRef.current?.focus()}
        icon="lock"
        required
      />

      {renderPasswordStrength()}

      <CustomInput
        ref={confirmPasswordInputRef}
        label="تأكيد كلمة المرور"
        placeholder="أعد كتابة كلمة المرور"
        value={formData.confirmPassword}
        onChangeText={(text) => updateFormData('confirmPassword', text)}
        type="password"
        error={errors.confirmPassword}
        returnKeyType="next"
        onSubmitEditing={() => referralInputRef.current?.focus()}
        icon="lock-outline"
        required
      />

      <CustomInput
        ref={referralInputRef}
        label="كود الإحالة (اختياري)"
        placeholder="أدخل كود الإحالة إن وجد"
        value={formData.referralCode}
        onChangeText={(text) => updateFormData('referralCode', text)}
        error={errors.referralCode}
        returnKeyType="done"
        clearable
        icon="card-giftcard"
        autoCapitalize="characters"
        maxLength={8}
      />
    </View>
  );

  // عرض الخطوة الثالثة - الشروط والأحكام
  const renderStep3 = () => (
    <View>
      <Text style={styles.stepTitle}>الشروط والأحكام</Text>
      <Text style={styles.stepDescription}>
        اقرأ واقبل شروط الاستخدام وسياسة الخصوصية
      </Text>

      {errors.acceptTerms && (
        <View style={styles.errorContainer}>
          <Icon name="error-outline" size={20} color={COLORS.error} />
          <Text style={styles.errorText}>{errors.acceptTerms}</Text>
        </View>
      )}

      <View style={styles.checkboxContainer}>
        <TouchableOpacity
          style={styles.checkboxRow}
          onPress={() => updateFormData('acceptTerms', !formData.acceptTerms)}
        >
          <View style={[styles.checkbox, formData.acceptTerms && styles.checkboxChecked]}>
            {formData.acceptTerms && (
              <Icon name="check" size={16} color={COLORS.white} />
            )}
          </View>
          <Text style={styles.checkboxText}>
            أوافق على{' '}
            <Text
              style={styles.linkText}
              onPress={() => setIsTermsModalVisible(true)}
            >
              شروط الاستخدام
            </Text>
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.checkboxRow}
          onPress={() => updateFormData('acceptPrivacy', !formData.acceptPrivacy)}
        >
          <View style={[styles.checkbox, formData.acceptPrivacy && styles.checkboxChecked]}>
            {formData.acceptPrivacy && (
              <Icon name="check" size={16} color={COLORS.white} />
            )}
          </View>
          <Text style={styles.checkboxText}>
            أوافق على{' '}
            <Text
              style={styles.linkText}
              onPress={() => setIsPrivacyModalVisible(true)}
            >
              سياسة الخصوصية
            </Text>
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.checkboxRow}
          onPress={() => updateFormData('subscribeNewsletter', !formData.subscribeNewsletter)}
        >
          <View style={[styles.checkbox, formData.subscribeNewsletter && styles.checkboxChecked]}>
            {formData.subscribeNewsletter && (
              <Icon name="check" size={16} color={COLORS.white} />
            )}
          </View>
          <Text style={styles.checkboxText}>
            أريد تلقي النشرة الإخبارية والعروض الخاصة
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.benefitsContainer}>
        <Text style={styles.benefitsTitle}>ماذا ستحصل عليه؟</Text>

        <View style={styles.benefitItem}>
          <Icon name="check-circle" size={20} color={COLORS.success} />
          <Text style={styles.benefitText}>بطاقات رقمية لا محدودة</Text>
        </View>

        <View style={styles.benefitItem}>
          <Icon name="check-circle" size={20} color={COLORS.success} />
          <Text style={styles.benefitText}>إحصائيات مفصلة</Text>
        </View>

        <View style={styles.benefitItem}>
          <Icon name="check-circle" size={20} color={COLORS.success} />
          <Text style={styles.benefitText}>مشاركة عبر QR كود</Text>
        </View>

        <View style={styles.benefitItem}>
          <Icon name="check-circle" size={20} color={COLORS.success} />
          <Text style={styles.benefitText}>تخصيص كامل للتصميم</Text>
        </View>
      </View>
    </View>
  );

  // عرض أزرار التنقل
  const renderNavigationButtons = () => (
    <View style={styles.navigationContainer}>
      {currentStep > 1 && (
        <CustomButton
          title="السابق"
          onPress={goToPreviousStep}
          variant="outline"
          size="medium"
          style={styles.navButton}
          icon="arrow-back"
        />
      )}

      <View style={styles.navButtonSpacer} />

      {currentStep < 3 ? (
        <CustomButton
          title="التالي"
          onPress={goToNextStep}
          variant="primary"
          size="medium"
          style={styles.navButton}
          icon="arrow-forward"
          iconPosition="right"
        />
      ) : (
        <CustomButton
          title="إنشاء الحساب"
          onPress={handleRegister}
          loading={isRegistering}
          disabled={isRegistering}
          variant="primary"
          size="large"
          style={styles.registerButton}
          icon="person-add"
        />
      )}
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
        <Animated.View
          style={[
            styles.header,
            {
              opacity: headerAnimation,
              transform: [{
                translateY: headerAnimation.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-30, 0],
                }),
              }],
            },
          ]}
        >
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="arrow-back" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>

          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>إنشاء حساب جديد</Text>
            <Text style={styles.headerSubtitle}>انضم إلى مزيون اليوم</Text>
          </View>
        </Animated.View>

        {renderProgressBar()}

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
                opacity: formAnimation,
                transform: [{
                  translateY: formAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: [20, 0],
                  }),
                }],
              },
            ]}
          >
            {renderErrorMessage()}

            {currentStep === 1 && renderStep1()}
            {currentStep === 2 && renderStep2()}
            {currentStep === 3 && renderStep3()}
          </Animated.View>
        </ScrollView>

        {renderNavigationButtons()}

        {/* رابط تسجيل الدخول */}
        <View style={styles.loginContainer}>
          <Text style={styles.loginText}>لديك حساب بالفعل؟ </Text>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.loginLink}>سجل الدخول</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* نافذة شروط الاستخدام */}
      <Modal
        visible={isTermsModalVisible}
        onClose={() => setIsTermsModalVisible(false)}
        title="شروط الاستخدام"
        size="large"
        scrollable
        showCloseButton
      >
        <View style={styles.modalContent}>
          <Text style={styles.modalText}>
            شروط الاستخدام الخاصة بتطبيق مزيون...
            {'\n\n'}
            هذا مثال على محتوى شروط الاستخدام. في التطبيق الحقيقي،
            ستحتاج لإدراج الشروط الفعلية هنا.
          </Text>
        </View>
      </Modal>

      {/* نافذة سياسة الخصوصية */}
      <Modal
        visible={isPrivacyModalVisible}
        onClose={() => setIsPrivacyModalVisible(false)}
        title="سياسة الخصوصية"
        size="large"
        scrollable
        showCloseButton
      >
        <View style={styles.modalContent}>
          <Text style={styles.modalText}>
            سياسة الخصوصية الخاصة بتطبيق مزيون...
            {'\n\n'}
            هذا مثال على محتوى سياسة الخصوصية. في التطبيق الحقيقي،
            ستحتاج لإدراج السياسة الفعلية هنا.
          </Text>
        </View>
      </Modal>

      {/* مؤشر التحميل العام */}
      {isRegistering && (
        <LoadingSpinner
          overlay
          fullScreen
          text="جاري إنشاء حسابك..."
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

  headerContent: {
    flex: 1,
  },

  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.textPrimary,
    fontFamily: 'Cairo-SemiBold',
  },

  headerSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 2,
    fontFamily: 'Cairo-Regular',
  },

  progressContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },

  progressBackground: {
    height: 6,
    backgroundColor: COLORS.gray100,
    borderRadius: 3,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 3,
  },

  progressText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    fontFamily: 'Cairo-Regular',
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
    padding: 20,
    marginVertical: 16,
    shadowColor: COLORS.black,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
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

  stepTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
    fontFamily: 'Cairo-Bold',
  },

  stepDescription: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginBottom: 24,
    lineHeight: 24,
    fontFamily: 'Cairo-Regular',
  },

  passwordStrengthContainer: {
    marginTop: 8,
    marginBottom: 16,
  },

  strengthBar: {
    height: 4,
    backgroundColor: COLORS.gray100,
    borderRadius: 2,
    overflow: 'hidden',
  },

  strengthFill: {
    height: '100%',
    borderRadius: 2,
  },

  strengthText: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'right',
    fontFamily: 'Cairo-Regular',
  },

  checkboxContainer: {
    marginBottom: 24,
  },

  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },

  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: COLORS.border,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },

  checkboxChecked: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },

  checkboxText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
    fontFamily: 'Cairo-Regular',
  },

  linkText: {
    color: COLORS.primary,
    fontWeight: '500',
    textDecorationLine: 'underline',
  },

  benefitsContainer: {
    backgroundColor: COLORS.primaryAlpha10,
    padding: 16,
    borderRadius: THEME_CONFIG.borderRadius.md,
    marginTop: 16,
  },

  benefitsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 12,
    fontFamily: 'Cairo-SemiBold',
  },

  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },

  benefitText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginLeft: 8,
    fontFamily: 'Cairo-Regular',
  },

  navigationContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  navButton: {
    flex: 1,
    maxWidth: 120,
  },

  navButtonSpacer: {
    flex: 1,
  },

  registerButton: {
    flex: 1,
  },

  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
  },

  loginText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    fontFamily: 'Cairo-Regular',
  },

  loginLink: {
    fontSize: 16,
    color: COLORS.primary,
    fontWeight: '600',
    fontFamily: 'Cairo-SemiBold',
  },

  modalContent: {
    padding: 20,
  },

  modalText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 22,
    fontFamily: 'Cairo-Regular',
  },
});

export default RegisterScreen;
