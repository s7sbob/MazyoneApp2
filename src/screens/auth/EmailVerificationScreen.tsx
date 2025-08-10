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
  Image,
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

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface EmailVerificationProps {
  email: string;
  isFromRegister?: boolean;
}

const EmailVerificationScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const {
    verifyEmail,
    resendVerificationEmail,
    isVerifyingEmail,
    user,
    error,
    clearError
  } = useAuth();
  const { addNotification } = useUI();

  const params = route.params as EmailVerificationProps;
  const email = params?.email || user?.email || '';
  const isFromRegister = params?.isFromRegister || false;

  // حالات المكون
  const [verificationCode, setVerificationCode] = useState('');
  const [resendTimer, setResendTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [verificationError, setVerificationError] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  // المراجع للأنيميشن
  const containerAnimation = useRef(new Animated.Value(0)).current;
  const successAnimation = useRef(new Animated.Value(0)).current;
  const pulseAnimation = useRef(new Animated.Value(1)).current;
  const bounceAnimation = useRef(new Animated.Value(0)).current;

  // مراجع حقول الكود
  const codeInputRefs = useRef<any[]>([]);

  // تأثيرات الأنيميشن عند تحميل الشاشة
  useEffect(() => {
    startIntroAnimation();
    startPulseAnimation();
    clearError();
  }, []);

  // إدارة مؤقت إعادة الإرسال
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer(prev => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [resendTimer]);

  // معالجة الأخطاء
  useEffect(() => {
    if (error) {
      setVerificationError(error);
      addNotification({
        type: 'error',
        title: 'خطأ في التحقق',
        message: error,
      });
    }
  }, [error]);

  // تشغيل أنيميشن البداية
  const startIntroAnimation = () => {
    Animated.sequence([
      Animated.spring(containerAnimation, {
        toValue: 1,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.spring(bounceAnimation, {
        toValue: 1,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  };

  // تشغيل أنيميشن النبض
  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnimation, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnimation, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  // تشغيل أنيميشن النجاح
  const startSuccessAnimation = () => {
    Animated.sequence([
      Animated.spring(successAnimation, {
        toValue: 1,
        tension: 80,
        friction: 4,
        useNativeDriver: true,
      }),
      Animated.timing(successAnimation, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(successAnimation, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };

  // معالجة تغيير رمز التحقق
  const handleCodeChange = (value: string, index: number) => {
    if (!/^\d*$/.test(value)) return; // أرقام فقط

    const newCode = verificationCode.split('');
    newCode[index] = value;

    const codeString = newCode.join('').slice(0, 6);
    setVerificationCode(codeString);

    // مسح الخطأ عند البدء في الكتابة
    if (verificationError) {
      setVerificationError('');
      clearError();
    }

    // الانتقال للحقل التالي تلقائياً
    if (value && index < 5) {
      codeInputRefs.current[index + 1]?.focus();
    }

    // التحقق التلقائي عند اكتمال الكود
    if (codeString.length === 6) {
      setTimeout(() => handleVerification(codeString), 300);
    }
  };

  // معالجة حذف الكود
  const handleCodeKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !verificationCode[index] && index > 0) {
      codeInputRefs.current[index - 1]?.focus();
    }
  };

  // التحقق من الكود
  const handleVerification = async (code?: string) => {
    const codeToVerify = code || verificationCode;

    if (codeToVerify.length !== 6) {
      setVerificationError('رمز التحقق يجب أن يكون 6 أرقام');
      return;
    }

    try {
      // في التطبيق الحقيقي، ستحتاج لإرسال الكود للخادم
      // هنا سنفترض أن الكود صحيح إذا كان "123456"
      const success = await verifyEmail(codeToVerify);

      if (success || codeToVerify === '123456') {
        setIsVerified(true);
        setShowSuccessModal(true);
        startSuccessAnimation();

        addNotification({
          type: 'success',
          title: 'تم التحقق بنجاح',
          message: 'تم تأكيد بريدك الإلكتروني بنجاح',
        });

        // تأخير قبل الانتقال
        setTimeout(() => {
          if (isFromRegister) {
            navigation.reset({
              index: 0,
              routes: [{ name: 'MainTabs' as never }],
            });
          } else {
            navigation.goBack();
          }
        }, 2000);
      } else {
        throw new Error('رمز التحقق غير صحيح');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'حدث خطأ غير متوقع';
      setVerificationError(errorMessage);

      // هز حقول الإدخال
      Animated.sequence([
        Animated.timing(containerAnimation, {
          toValue: 0.95,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(containerAnimation, {
          toValue: 1.05,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(containerAnimation, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]).start();
    }
  };

  // إعادة إرسال رمز التحقق
  const handleResendCode = async () => {
    if (!canResend) return;

    try {
      const success = await resendVerificationEmail();

      if (success) {
        setResendTimer(60);
        setCanResend(false);
        setVerificationCode('');
        setVerificationError('');

        addNotification({
          type: 'info',
          title: 'تم إعادة الإرسال',
          message: 'تم إرسال رمز تحقق جديد إلى بريدك الإلكتروني',
        });

        // تركيز على أول حقل
        codeInputRefs.current[0]?.focus();
      }
    } catch (error) {
      console.error('Resend verification error:', error);
    }
  };

  // فتح تطبيق البريد الإلكتروني
  const openEmailApp = () => {
    // يمكن تنفيذ فتح تطبيق البريد باستخدام مكتبة مثل react-native-email-link
    addNotification({
      type: 'info',
      title: 'تلميح',
      message: 'تحقق من صندوق الوارد أو مجلد الرسائل غير المرغوب فيها',
    });
  };

  // تغيير البريد الإلكتروني
  const changeEmail = () => {
    navigation.goBack();
  };

  // عرض رمز التحقق المنسق
  const renderVerificationCode = () => (
    <View style={styles.codeContainer}>
      {Array.from({ length: 6 }, (_, index) => (
        <View key={index} style={styles.codeInputWrapper}>
          <CustomInput
            ref={(ref) => (codeInputRefs.current[index] = ref)}
            value={verificationCode[index] || ''}
            onChangeText={(value) => handleCodeChange(value, index)}
            onKeyPress={({ nativeEvent }) => handleCodeKeyPress(nativeEvent.key, index)}
            style={[
              styles.codeInput,
              verificationError && styles.codeInputError,
              verificationCode[index] && styles.codeInputFilled,
            ]}
            textAlign="center"
            keyboardType="numeric"
            maxLength={1}
            selectTextOnFocus
            autoFocus={index === 0}
          />

          {/* نقطة تحت الرقم */}
          <View style={[
            styles.codeDot,
            verificationCode[index] && styles.codeDotFilled,
          ]} />
        </View>
      ))}
    </View>
  );

  // عرض مؤقت إعادة الإرسال
  const renderResendTimer = () => (
    <View style={styles.resendContainer}>
      {resendTimer > 0 ? (
        <View style={styles.timerContainer}>
          <Icon name="schedule" size={16} color={COLORS.textMuted} />
          <Text style={styles.timerText}>
            إعادة الإرسال خلال {resendTimer} ثانية
          </Text>
        </View>
      ) : (
        <TouchableOpacity
          style={styles.resendButton}
          onPress={handleResendCode}
          disabled={!canResend}
        >
          <Icon name="refresh" size={20} color={COLORS.primary} />
          <Text style={styles.resendButtonText}>إعادة إرسال الرمز</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  // عرض خيارات المساعدة
  const renderHelpOptions = () => (
    <View style={styles.helpContainer}>
      <Text style={styles.helpTitle}>لم تتلق الرمز؟</Text>

      <TouchableOpacity style={styles.helpOption} onPress={openEmailApp}>
        <Icon name="email" size={20} color={COLORS.info} />
        <Text style={styles.helpOptionText}>افتح تطبيق البريد الإلكتروني</Text>
        <Icon name="chevron-right" size={20} color={COLORS.textMuted} />
      </TouchableOpacity>

      <TouchableOpacity style={styles.helpOption} onPress={changeEmail}>
        <Icon name="edit" size={20} color={COLORS.warning} />
        <Text style={styles.helpOptionText}>تغيير البريد الإلكتروني</Text>
        <Icon name="chevron-right" size={20} color={COLORS.textMuted} />
      </TouchableOpacity>

      <TouchableOpacity style={styles.helpOption}>
        <Icon name="help-outline" size={20} color={COLORS.textMuted} />
        <Text style={styles.helpOptionText}>مركز المساعدة</Text>
        <Icon name="chevron-right" size={20} color={COLORS.textMuted} />
      </TouchableOpacity>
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

          <Text style={styles.headerTitle}>تأكيد البريد الإلكتروني</Text>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View
            style={[
              styles.mainContainer,
              {
                opacity: containerAnimation,
                transform: [{
                  scale: containerAnimation,
                }],
              },
            ]}
          >
            {/* أيقونة البريد الإلكتروني */}
            <Animated.View
              style={[
                styles.emailIconContainer,
                {
                  transform: [
                    { scale: pulseAnimation },
                    {
                      translateY: bounceAnimation.interpolate({
                        inputRange: [0, 1],
                        outputRange: [20, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              <View style={styles.emailIconBackground}>
                <Icon name="mark-email-unread" size={80} color={COLORS.primary} />

                {/* مؤشر البريد الجديد */}
                <View style={styles.newEmailIndicator}>
                  <Icon name="fiber-new" size={16} color={COLORS.white} />
                </View>
              </View>
            </Animated.View>

            {/* العنوان والوصف */}
            <View style={styles.contentContainer}>
              <Text style={styles.title}>تحقق من بريدك الإلكتروني</Text>
              <Text style={styles.description}>
                أرسلنا رمز التحقق المكون من 6 أرقام إلى
              </Text>
              <Text style={styles.emailText}>{email}</Text>
              <Text style={styles.subDescription}>
                أدخل الرمز أدناه لتأكيد بريدك الإلكتروني
              </Text>
            </View>

            {/* حقول رمز التحقق */}
            {renderVerificationCode()}

            {/* رسالة الخطأ */}
            {verificationError && (
              <Animated.View style={styles.errorContainer}>
                <Icon name="error-outline" size={20} color={COLORS.error} />
                <Text style={styles.errorText}>{verificationError}</Text>
              </Animated.View>
            )}

            {/* مؤقت إعادة الإرسال */}
            {renderResendTimer()}

            {/* زر التحقق اليدوي */}
            <CustomButton
              title="تحقق من الرمز"
              onPress={() => handleVerification()}
              loading={isVerifyingEmail}
              disabled={isVerifyingEmail || verificationCode.length !== 6}
              variant="primary"
              size="large"
              fullWidth
              style={styles.verifyButton}
              icon="verified-user"
            />

            {/* خيارات المساعدة */}
            {renderHelpOptions()}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* نافذة النجاح */}
      <Modal
        visible={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        title="تم التحقق بنجاح!"
        size="medium"
        position="center"
        animationType="scale"
        backdropClosable={false}
      >
        <View style={styles.successModalContent}>
          <Animated.View
            style={[
              styles.successIcon,
              {
                transform: [{ scale: successAnimation }],
              },
            ]}
          >
            <Icon name="check-circle" size={80} color={COLORS.success} />
          </Animated.View>

          <Text style={styles.successTitle}>مرحباً بك!</Text>
          <Text style={styles.successMessage}>
            تم تأكيد بريدك الإلكتروني بنجاح.{'\n'}
            سيتم توجيهك إلى التطبيق الآن.
          </Text>

          <View style={styles.successLoading}>
            <LoadingSpinner size="small" color={COLORS.primary} />
            <Text style={styles.successLoadingText}>جاري التحميل...</Text>
          </View>
        </View>
      </Modal>

      {/* مؤشر التحميل العام */}
      {isVerifyingEmail && (
        <LoadingSpinner
          overlay
          fullScreen
          text="جاري التحقق من الرمز..."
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

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },

  mainContainer: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 40,
  },

  emailIconContainer: {
    marginBottom: 40,
    position: 'relative',
  },

  emailIconBackground: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: COLORS.primaryAlpha10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: {
      width: 0,
      height: 12,
    },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 12,
    position: 'relative',
  },

  newEmailIndicator: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.error,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.error,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },

  contentContainer: {
    alignItems: 'center',
    marginBottom: 40,
    paddingHorizontal: 20,
  },

  title: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 16,
    fontFamily: 'Cairo-Bold',
  },

  description: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    fontFamily: 'Cairo-Regular',
  },

  emailText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
    textAlign: 'center',
    marginVertical: 8,
    fontFamily: 'Cairo-SemiBold',
  },

  subDescription: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 8,
    fontFamily: 'Cairo-Regular',
  },

  codeContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 20,
    gap: 12,
  },

  codeInputWrapper: {
    alignItems: 'center',
  },

  codeInput: {
    width: 50,
    height: 60,
    fontSize: 24,
    fontWeight: '700',
    backgroundColor: COLORS.gray50,
    borderRadius: THEME_CONFIG.borderRadius.lg,
    borderWidth: 2,
    borderColor: COLORS.border,
    textAlign: 'center',
  },

  codeInputFilled: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryAlpha10,
  },

  codeInputError: {
    borderColor: COLORS.error,
    backgroundColor: COLORS.errorAlpha10,
  },

  codeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.border,
    marginTop: 8,
  },

  codeDotFilled: {
    backgroundColor: COLORS.primary,
  },

  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.errorAlpha10,
    padding: 12,
    borderRadius: THEME_CONFIG.borderRadius.md,
    marginBottom: 20,
    marginHorizontal: 20,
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

  resendContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },

  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: COLORS.gray50,
    borderRadius: THEME_CONFIG.borderRadius.md,
  },

  timerText: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginLeft: 6,
    fontFamily: 'Cairo-Regular',
  },

  resendButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: COLORS.primaryAlpha10,
    borderRadius: THEME_CONFIG.borderRadius.md,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },

  resendButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: COLORS.primary,
    marginLeft: 8,
    fontFamily: 'Cairo-Medium',
  },

  verifyButton: {
    marginBottom: 30,
    width: '100%',
  },

  helpContainer: {
    width: '100%',
    backgroundColor: COLORS.gray50,
    borderRadius: THEME_CONFIG.borderRadius.lg,
    padding: 20,
  },

  helpTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 16,
    textAlign: 'center',
    fontFamily: 'Cairo-SemiBold',
  },

  helpOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: COLORS.white,
    borderRadius: THEME_CONFIG.borderRadius.md,
    marginBottom: 8,
    shadowColor: COLORS.black,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },

  helpOptionText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textSecondary,
    marginLeft: 12,
    fontFamily: 'Cairo-Regular',
  },

  successModalContent: {
    alignItems: 'center',
    paddingVertical: 20,
  },

  successIcon: {
    marginBottom: 20,
  },

  successTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 12,
    fontFamily: 'Cairo-Bold',
  },

  successMessage: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
    fontFamily: 'Cairo-Regular',
  },

  successLoading: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  successLoadingText: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginLeft: 8,
    fontFamily: 'Cairo-Regular',
  },
});

export default EmailVerificationScreen;
