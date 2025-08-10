import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Animated,
  StatusBar,
  Image,
  BackHandler,
  AppState,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo'; // Corrected import

// استيراد المكونات والـ hooks
import { LoadingSpinner } from '../components/common';
import { useStore, useAuth, useUI } from '../store';
import { COLORS, THEME_CONFIG } from '../utils/theme/colors';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface AppInitializationStep {
  id: string;
  name: string;
  description: string;
  progress: number;
  completed: boolean;
}

const SplashScreen: React.FC = () => {
  const navigation = useNavigation();
  const { initializeApp, isInitialized, isHydrated } = useStore();
  const { user, token, loadStoredAuth } = useAuth();
  const { addNotification } = useUI();

  // حالات المكون
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);
  const [isConnected, setIsConnected] = useState(true);
  const [initializationSteps, setInitializationSteps] = useState<AppInitializationStep[]>([
    {
      id: 'storage',
      name: 'تحميل البيانات المحفوظة',
      description: 'استعادة بياناتك الشخصية...',
      progress: 0,
      completed: false,
    },
    {
      id: 'network',
      name: 'فحص الاتصال',
      description: 'التحقق من الاتصال بالإنترنت...',
      progress: 0,
      completed: false,
    },
    {
      id: 'auth',
      name: 'تحقق الهوية',
      description: 'التحقق من حالة تسجيل الدخول...',
      progress: 0,
      completed: false,
    },
    {
      id: 'data',
      name: 'تحميل البيانات',
      description: 'جلب أحدث المعلومات...',
      progress: 0,
      completed: false,
    },
    {
      id: 'finalize',
      name: 'الانتهاء',
      description: 'إعداد واجهة التطبيق...',
      progress: 0,
      completed: false,
    },
  ]);

  // المراجع للأنيميشن
  const logoAnimation = useRef(new Animated.Value(0)).current;
  const textAnimation = useRef(new Animated.Value(0)).current;
  const progressAnimation = useRef(new Animated.Value(0)).current;
  const pulseAnimation = useRef(new Animated.Value(1)).current;
  const fadeInAnimation = useRef(new Animated.Value(0)).current;
  const scaleAnimation = useRef(new Animated.Value(0.8)).current;
  const rotateAnimation = useRef(new Animated.Value(0)).current;

  // متغيرات التحكم
  const initializationTimeout = useRef<NodeJS.Timeout>();
  const minimumDisplayTime = 3000; // 3 ثوانِ كحد أدنى لعرض الشاشة
  const startTime = useRef(Date.now());

  // تأثيرات التحميل
  useEffect(() => {
    initializeSplashScreen();
    setupBackHandler();
    setupAppStateListener();

    return cleanup;
  }, []);

  // مراقبة حالة التهيئة
  useEffect(() => {
    if (isInitialized && isHydrated) {
      completeInitialization();
    }
  }, [isInitialized, isHydrated]);

  // إعداد شاشة البداية
  const initializeSplashScreen = async () => {
    // منع العودة من هذه الشاشة
    StatusBar.setHidden(true);

    // بدء الأنيميشن
    startInitialAnimations();

    // بدء عملية التهيئة
    await performInitialization();
  };

  // بدء الأنيميشن الأولي
  const startInitialAnimations = () => {
    // أنيميشن ظهور الشعار
    Animated.sequence([
      Animated.delay(300),
      Animated.parallel([
        Animated.spring(logoAnimation, {
          toValue: 1,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnimation, {
          toValue: 1,
          tension: 60,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(fadeInAnimation, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    // أنيميشن النص
    Animated.sequence([
      Animated.delay(800),
      Animated.timing(textAnimation, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    // أنيميشن النبض المستمر
    startPulseAnimation();

    // أنيميشن الدوران للشعار
    startRotationAnimation();
  };

  // أنيميشن النبض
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

  // أنيميشن الدوران
  const startRotationAnimation = () => {
    Animated.loop(
      Animated.timing(rotateAnimation, {
        toValue: 1,
        duration: 8000,
        useNativeDriver: true,
      })
    ).start();
  };

  // تنفيذ عملية التهيئة
  const performInitialization = async () => {
    try {
      // الخطوة 1: تحميل البيانات المحفوظة
      await executeStep('storage', async () => {
        await new Promise(resolve => setTimeout(resolve, 500));
        return true;
      });

      // الخطوة 2: فحص الاتصال
      await executeStep('network', async () => {
        const netInfo = await NetInfo.fetch();
        const connected = netInfo.isConnected && netInfo.isInternetReachable;
        setIsConnected(connected ?? false);
        return true;
      });

      // الخطوة 3: تحقق الهوية
      await executeStep('auth', async () => {
        if (token) {
          await loadStoredAuth();
        }
        return true;
      });

      // الخطوة 4: تحميل البيانات
      await executeStep('data', async () => {
        await initializeApp();
        return true;
      });

      // الخطوة 5: الانتهاء
      await executeStep('finalize', async () => {
        await new Promise(resolve => setTimeout(resolve, 300));
        return true;
      });

    } catch (error) {
      console.error('Initialization error:', error);
      handleInitializationError(error);
    }
  };

  // تنفيذ خطوة محددة
  const executeStep = async (stepId: string, action: () => Promise<boolean>) => {
    const stepIndex = initializationSteps.findIndex(step => step.id === stepId);
    if (stepIndex === -1) return;

    setCurrentStep(stepIndex);

    // تحديث حالة الخطوة الحالية
    updateStepProgress(stepId, 0, false);

    // محاكاة التقدم
    const progressInterval = setInterval(() => {
      updateStepProgress(stepId, undefined, false, 10);
    }, 100);

    try {
      // تنفيذ الإجراء
      const success = await action();

      clearInterval(progressInterval);

      if (success) {
        updateStepProgress(stepId, 100, true);

        // تحديث التقدم العام
        const completedSteps = stepIndex + 1;
        const overallProgress = (completedSteps / initializationSteps.length) * 100;
        setLoadingProgress(overallProgress);

        // أنيميشن التقدم
        Animated.timing(progressAnimation, {
          toValue: overallProgress / 100,
          duration: 300,
          useNativeDriver: false,
        }).start();

        // تأخير قصير بين الخطوات
        await new Promise(resolve => setTimeout(resolve, 200));
      } else {
        throw new Error(`فشل في الخطوة: ${stepId}`);
      }
    } catch (error) {
      clearInterval(progressInterval);
      throw error;
    }
  };

  // تحديث تقدم الخطوة
  const updateStepProgress = (
    stepId: string,
    progress?: number,
    completed?: boolean,
    increment?: number
  ) => {
    setInitializationSteps(prev =>
      prev.map(step => {
        if (step.id === stepId) {
          let newProgress = progress !== undefined ? progress : step.progress;

          if (increment && !completed) {
            newProgress = Math.min(newProgress + increment, 90);
          }

          return {
            ...step,
            progress: newProgress,
            completed: completed !== undefined ? completed : step.completed,
          };
        }
        return step;
      })
    );
  };

  // إكمال التهيئة
  const completeInitialization = async () => {
    const elapsedTime = Date.now() - startTime.current;
    const remainingTime = Math.max(0, minimumDisplayTime - elapsedTime);

    // انتظار الحد الأدنى لوقت العرض
    if (remainingTime > 0) {
      await new Promise(resolve => setTimeout(resolve, remainingTime));
    }

    // أنيميشن الخروج
    await performExitAnimation();

    // تحديد الشاشة التالية
    determineNextScreen();
  };

  // أنيميشن الخروج
  const performExitAnimation = () => {
    return new Promise<void>((resolve) => {
      Animated.parallel([
        Animated.timing(fadeInAnimation, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnimation, {
          toValue: 1.2,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start(() => {
        StatusBar.setHidden(false);
        resolve();
      });
    });
  };

  // تحديد الشاشة التالية
  const determineNextScreen = async () => {
    try {
      // فحص إكمال التعريف
      const onboardingCompleted = await AsyncStorage.getItem('onboarding_completed');

      if (!onboardingCompleted) {
        navigation.replace('Onboarding' as never);
        return;
      }

      // فحص تسجيل الدخول
      if (user && token) {
        navigation.replace('MainTabs' as never);
      } else {
        navigation.replace('Login' as never);
      }
    } catch (error) {
      console.error('Navigation error:', error);
      navigation.replace('Login' as never);
    }
  };

  // معالجة خطأ التهيئة
  const handleInitializationError = (error: any) => {
    addNotification({
      type: 'error',
      title: 'خطأ في التهيئة',
      message: 'حدث خطأ أثناء تحميل التطبيق. سيتم المحاولة مرة أخرى.',
      persistent: true,
    });

    // إعادة المحاولة بعد تأخير
    initializationTimeout.current = setTimeout(() => {
      performInitialization();
    }, 2000);
  };

  // إعداد معالج زر الرجوع
  const setupBackHandler = () => {
    const backAction = () => {
      // منع الخروج من شاشة البداية
      return true;
    };

    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => backHandler.remove();
  };

  // إعداد مستمع حالة التطبيق
  const setupAppStateListener = () => {
    const handleAppStateChange = (nextAppState: string) => {
      if (nextAppState === 'active') {
        // إعادة فحص الشبكة عند عودة التطبيق للمقدمة
        NetInfo.fetch().then(state => {
          const connected = state.isConnected && state.isInternetReachable;
          setIsConnected(connected ?? false);
        });
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  };

  // تنظيف الموارد
  const cleanup = () => {
    if (initializationTimeout.current) {
      clearTimeout(initializationTimeout.current);
    }
  };

  // عرض معلومات الخطوة الحالية
  const renderCurrentStep = () => {
    const step = initializationSteps[currentStep];
    if (!step) return null;

    return (
      <Animated.View
        style={[
          styles.stepContainer,
          {
            opacity: textAnimation,
            transform: [{
              translateY: textAnimation.interpolate({
                inputRange: [0, 1],
                outputRange: [20, 0],
              }),
            }],
          },
        ]}
      >
        <Text style={styles.stepName}>{step.name}</Text>
        <Text style={styles.stepDescription}>{step.description}</Text>

        {/* شريط تقدم الخطوة */}
        <View style={styles.stepProgressContainer}>
          <View style={styles.stepProgressBackground}>
            <Animated.View
              style={[
                styles.stepProgressFill,
                {
                  width: `${step.progress}%`,
                },
              ]}
            />
          </View>
          <Text style={styles.stepProgressText}>{Math.round(step.progress)}%</Text>
        </View>
      </Animated.View>
    );
  };

  // عرض شريط التقدم العام
  const renderOverallProgress = () => (
    <View style={styles.progressContainer}>
      <View style={styles.progressBackground}>
        <Animated.View
          style={[
            styles.progressFill,
            {
              width: progressAnimation.interpolate({
                inputRange: [0, 1],
                outputRange: ['0%', '100%'],
              }),
            },
          ]}
        />
      </View>
      <Text style={styles.progressText}>
        {Math.round(loadingProgress)}% مكتمل
      </Text>
    </View>
  );

  // عرض حالة الاتصال
  const renderConnectionStatus = () => (
    <View style={styles.connectionContainer}>
      <Icon
        name={isConnected ? "wifi" : "wifi-off"}
        size={16}
        color={isConnected ? COLORS.success : COLORS.error}
      />
      <Text style={[
        styles.connectionText,
        { color: isConnected ? COLORS.success : COLORS.error }
      ]}>
        {isConnected ? 'متصل' : 'غير متصل'}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar hidden />

      {/* خلفية متدرجة */}
      <View style={styles.backgroundGradient}>
        {/* شبكة النقاط المتحركة */}
        <View style={styles.dotsPattern}>
          {Array.from({ length: 20 }, (_, i) => (
            <Animated.View
              key={i}
              style={[
                styles.dot,
                {
                  opacity: fadeInAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, 0.1 + (i % 3) * 0.1],
                  }),
                  transform: [{
                    scale: pulseAnimation.interpolate({
                      inputRange: [1, 1.1],
                      outputRange: [1, 1 + (i % 2) * 0.2],
                    }),
                  }],
                },
              ]}
            />
          ))}
        </View>

        {/* المحتوى الرئيسي */}
        <View style={styles.mainContent}>
          {/* منطقة الشعار */}
          <Animated.View
            style={[
              styles.logoContainer,
              {
                opacity: fadeInAnimation,
                transform: [
                  { scale: scaleAnimation },
                  {
                    scale: pulseAnimation,
                  },
                  {
                    rotate: rotateAnimation.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0deg', '360deg'],
                    }),
                  },
                ],
              },
            ]}
          >
            <View style={styles.logoBackground}>
              <Icon name="business-center" size={80} color={COLORS.white} />
            </View>

            {/* حلقات متحركة حول الشعار */}
            <Animated.View
              style={[
                styles.logoRing,
                {
                  transform: [{
                    rotate: rotateAnimation.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0deg', '-360deg'],
                    }),
                  }],
                },
              ]}
            />
            <Animated.View
              style={[
                styles.logoRing,
                styles.logoRingOuter,
                {
                  transform: [{
                    rotate: rotateAnimation.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0deg', '360deg'],
                    }),
                  }],
                },
              ]}
            />
          </Animated.View>

          {/* معلومات التطبيق */}
          <Animated.View
            style={[
              styles.appInfoContainer,
              {
                opacity: textAnimation,
                transform: [{
                  translateY: textAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: [30, 0],
                  }),
                }],
              },
            ]}
          >
            <Text style={styles.appName}>مزيون</Text>
            <Text style={styles.appTagline}>بطاقتك الرقمية الذكية</Text>
            <Text style={styles.appVersion}>الإصدار 1.0.0</Text>
          </Animated.View>

          {/* معلومات التحميل */}
          <View style={styles.loadingSection}>
            {renderCurrentStep()}
            {renderOverallProgress()}

            {/* مؤشر التحميل المتحرك */}
            <View style={styles.spinnerContainer}>
              <LoadingSpinner
                size="large"
                color={COLORS.white}
                text=""
              />
            </View>
          </View>
        </View>

        {/* معلومات إضافية في الأسفل */}
        <View style={styles.footerInfo}>
          {renderConnectionStatus()}

          <View style={styles.companyInfo}>
            <Text style={styles.companyText}>مطور بواسطة فريق مزيون</Text>
            <Text style={styles.copyrightText}>© 2024 جميع الحقوق محفوظة</Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  backgroundGradient: {
    flex: 1,
    backgroundColor: COLORS.primary,
    background: `linear-gradient(135deg, ${COLORS.primary} 0%, ${COLORS.secondary} 100%)`,
  },

  dotsPattern: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    alignContent: 'space-around',
    padding: 20,
  },

  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.white,
  },

  mainContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },

  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 50,
    position: 'relative',
  },

  logoBackground: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: COLORS.whiteAlpha20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.black,
    shadowOffset: {
      width: 0,
      height: 20,
    },
    shadowOpacity: 0.3,
    shadowRadius: 30,
    elevation: 20,
  },

  logoRing: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 2,
    borderColor: COLORS.whiteAlpha30,
    borderStyle: 'dashed',
  },

  logoRingOuter: {
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 1,
    borderColor: COLORS.whiteAlpha20,
  },

  appInfoContainer: {
    alignItems: 'center',
    marginBottom: 60,
  },

  appName: {
    fontSize: 42,
    fontWeight: '800',
    color: COLORS.white,
    textAlign: 'center',
    marginBottom: 8,
    fontFamily: 'Cairo-ExtraBold',
    textShadowColor: COLORS.blackAlpha30,
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },

  appTagline: {
    fontSize: 18,
    fontWeight: '500',
    color: COLORS.whiteAlpha90,
    textAlign: 'center',
    marginBottom: 8,
    fontFamily: 'Cairo-Medium',
  },

  appVersion: {
    fontSize: 14,
    color: COLORS.whiteAlpha70,
    textAlign: 'center',
    fontFamily: 'Cairo-Regular',
  },

  loadingSection: {
    width: '100%',
    alignItems: 'center',
  },

  stepContainer: {
    alignItems: 'center',
    marginBottom: 30,
    width: '100%',
  },

  stepName: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.white,
    textAlign: 'center',
    marginBottom: 6,
    fontFamily: 'Cairo-SemiBold',
  },

  stepDescription: {
    fontSize: 14,
    color: COLORS.whiteAlpha80,
    textAlign: 'center',
    marginBottom: 16,
    fontFamily: 'Cairo-Regular',
  },

  stepProgressContainer: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
  },

  stepProgressBackground: {
    flex: 1,
    height: 6,
    backgroundColor: COLORS.whiteAlpha30,
    borderRadius: 3,
    overflow: 'hidden',
  },

  stepProgressFill: {
    height: '100%',
    backgroundColor: COLORS.white,
    borderRadius: 3,
  },

  stepProgressText: {
    fontSize: 12,
    color: COLORS.white,
    marginLeft: 12,
    fontFamily: 'Cairo-Medium',
    minWidth: 40,
    textAlign: 'right',
  },

  progressContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 20,
  },

  progressBackground: {
    width: '100%',
    height: 8,
    backgroundColor: COLORS.whiteAlpha30,
    borderRadius: 4,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    backgroundColor: COLORS.white,
    borderRadius: 4,
  },

  progressText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.white,
    marginTop: 12,
    fontFamily: 'Cairo-Medium',
  },

  spinnerContainer: {
    marginTop: 20,
  },

  footerInfo: {
    paddingHorizontal: 40,
    paddingBottom: 40,
    alignItems: 'center',
  },

  connectionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: COLORS.whiteAlpha20,
    borderRadius: THEME_CONFIG.borderRadius.md,
  },

  connectionText: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 6,
    fontFamily: 'Cairo-Medium',
  },

  companyInfo: {
    alignItems: 'center',
  },

  companyText: {
    fontSize: 12,
    color: COLORS.whiteAlpha80,
    textAlign: 'center',
    marginBottom: 4,
    fontFamily: 'Cairo-Regular',
  },

  copyrightText: {
    fontSize: 10,
    color: COLORS.whiteAlpha60,
    textAlign: 'center',
    fontFamily: 'Cairo-Regular',
  },
});

export default SplashScreen;
