import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Animated,
  Image,
  StatusBar,
  PanGestureHandler,
  State,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';

// استيراد المكونات والـ hooks
import { CustomButton } from '../../components/common';
import { useUI } from '../../store';
import { COLORS, THEME_CONFIG } from '../../utils/theme/colors';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface OnboardingSlide {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  image: any; // في التطبيق الحقيقي ستكون require('../assets/...')
  backgroundColor: string;
  textColor: string;
  features: string[];
}

const OnboardingScreen: React.FC = () => {
  const navigation = useNavigation();
  const { addNotification } = useUI();

  // بيانات الشرائح
  const slides: OnboardingSlide[] = [
    {
      id: '1',
      title: 'مرحباً بك في مزيون',
      subtitle: 'بطاقتك الرقمية الذكية',
      description: 'أنشئ بطاقات تعريف رقمية احترافية وشاركها مع العالم بطريقة حديثة وذكية',
      image: null, // استبدل بصورة حقيقية
      backgroundColor: COLORS.primary,
      textColor: COLORS.white,
      features: [
        'تصميم احترافي وحديث',
        'سهولة في الاستخدام',
        'مشاركة فورية'
      ]
    },
    {
      id: '2',
      title: 'بطاقات لا محدودة',
      subtitle: 'أنشئ بطاقات متعددة',
      description: 'أنشئ بطاقات مختلفة لكل مناسبة - عمل، شخصية، أحداث خاصة، ومشاريع متنوعة',
      image: null,
      backgroundColor: COLORS.secondary,
      textColor: COLORS.white,
      features: [
        'بطاقات متعددة',
        'تخصيص كامل',
        'قوالب جاهزة'
      ]
    },
    {
      id: '3',
      title: 'مشاركة ذكية',
      subtitle: 'QR كود وروابط مباشرة',
      description: 'شارك بطاقتك عبر QR كود، روابط مباشرة، أو عبر وسائل التواصل الاجتماعي بضغطة واحدة',
      image: null,
      backgroundColor: COLORS.accent,
      textColor: COLORS.white,
      features: [
        'QR كود متقدم',
        'روابط مباشرة',
        'مشاركة اجتماعية'
      ]
    },
    {
      id: '4',
      title: 'إحصائيات مفصلة',
      subtitle: 'تتبع أداء بطاقاتك',
      description: 'احصل على تحليلات شاملة لمشاهدات بطاقاتك وتفاعل الزوار معها',
      image: null,
      backgroundColor: COLORS.success,
      textColor: COLORS.white,
      features: [
        'تحليلات شاملة',
        'إحصائيات متقدمة',
        'تقارير مفصلة'
      ]
    },
    {
      id: '5',
      title: 'جاهز للبدء؟',
      subtitle: 'ابدأ رحلتك الآن',
      description: 'أنشئ حسابك الآن واستمتع بتجربة البطاقات الرقمية الأكثر تطوراً في المنطقة',
      image: null,
      backgroundColor: COLORS.primary,
      textColor: COLORS.white,
      features: [
        'تسجيل سريع',
        'بدء فوري',
        'دعم كامل'
      ]
    }
  ];

  // حالات المكون
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  // المراجع للأنيميشن
  const scrollX = useRef(new Animated.Value(0)).current;
  const slideAnimation = useRef(new Animated.Value(0)).current;
  const progressAnimation = useRef(new Animated.Value(0)).current;
  const backgroundAnimation = useRef(new Animated.Value(0)).current;
  const fadeAnimation = useRef(new Animated.Value(1)).current;

  // مراجع عامة
  const slideRef = useRef<any>(null);
  const autoPlayRef = useRef<NodeJS.Timeout>();

  // تأثيرات التحميل
  useEffect(() => {
    startIntroAnimation();
    startAutoPlay();
    return () => stopAutoPlay();
  }, []);

  // تحديث التقدم
  useEffect(() => {
    updateProgress();
  }, [currentIndex]);

  // بدء أنيميشن الدخول
  const startIntroAnimation = () => {
    Animated.sequence([
      Animated.timing(slideAnimation, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(progressAnimation, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  };

  // تحديث شريط التقدم
  const updateProgress = () => {
    Animated.timing(progressAnimation, {
      toValue: (currentIndex + 1) / slides.length,
      duration: 300,
      useNativeDriver: false,
    }).start();
  };

  // بدء التشغيل التلقائي
  const startAutoPlay = () => {
    if (!isAutoPlaying) return;

    autoPlayRef.current = setTimeout(() => {
      if (currentIndex < slides.length - 1) {
        goToNextSlide();
      } else {
        setIsAutoPlaying(false);
      }
    }, 4000);
  };

  // إيقاف التشغيل التلقائي
  const stopAutoPlay = () => {
    if (autoPlayRef.current) {
      clearTimeout(autoPlayRef.current);
    }
  };

  // الانتقال للشريحة التالية
  const goToNextSlide = () => {
    if (currentIndex < slides.length - 1) {
      const nextIndex = currentIndex + 1;
      setCurrentIndex(nextIndex);

      // أنيميشن الانتقال
      Animated.parallel([
        Animated.timing(fadeAnimation, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(backgroundAnimation, {
          toValue: nextIndex,
          duration: 400,
          useNativeDriver: false,
        }),
      ]).start(() => {
        Animated.timing(fadeAnimation, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }).start();
      });

      // إعادة بدء التشغيل التلقائي
      if (isAutoPlaying) {
        stopAutoPlay();
        startAutoPlay();
      }
    }
  };

  // الانتقال للشريحة السابقة
  const goToPreviousSlide = () => {
    if (currentIndex > 0) {
      const prevIndex = currentIndex - 1;
      setCurrentIndex(prevIndex);

      // أنيميشن الانتقال
      Animated.parallel([
        Animated.timing(fadeAnimation, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(backgroundAnimation, {
          toValue: prevIndex,
          duration: 400,
          useNativeDriver: false,
        }),
      ]).start(() => {
        Animated.timing(fadeAnimation, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }).start();
      });

      // إعادة بدء التشغيل التلقائي
      if (isAutoPlaying) {
        stopAutoPlay();
        startAutoPlay();
      }
    }
  };

  // الانتقال لشريحة محددة
  const goToSlide = (index: number) => {
    if (index >= 0 && index < slides.length && index !== currentIndex) {
      setCurrentIndex(index);

      Animated.parallel([
        Animated.timing(fadeAnimation, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(backgroundAnimation, {
          toValue: index,
          duration: 400,
          useNativeDriver: false,
        }),
      ]).start(() => {
        Animated.timing(fadeAnimation, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }).start();
      });

      // إيقاف التشغيل التلقائي عند التفاعل اليدوي
      setIsAutoPlaying(false);
      stopAutoPlay();
    }
  };

  // تخطي التعريف
  const skipOnboarding = async () => {
    try {
      await AsyncStorage.setItem('onboarding_completed', 'true');
      navigation.replace('Login' as never);
    } catch (error) {
      console.error('Skip onboarding error:', error);
    }
  };

  // إكمال التعريف
  const completeOnboarding = async () => {
    try {
      await AsyncStorage.setItem('onboarding_completed', 'true');

      addNotification({
        type: 'success',
        title: 'مرحباً بك!',
        message: 'استمتع بتجربة مزيون',
      });

      navigation.replace('Login' as never);
    } catch (error) {
      console.error('Complete onboarding error:', error);
    }
  };

  // تبديل التشغيل التلقائي
  const toggleAutoPlay = () => {
    const newAutoPlay = !isAutoPlaying;
    setIsAutoPlaying(newAutoPlay);

    if (newAutoPlay) {
      startAutoPlay();
    } else {
      stopAutoPlay();
    }
  };

  // عرض مؤشرات الشرائح
  const renderPaginationDots = () => (
    <View style={styles.paginationContainer}>
      {slides.map((_, index) => (
        <TouchableOpacity
          key={index}
          style={[
            styles.paginationDot,
            index === currentIndex && styles.paginationDotActive,
          ]}
          onPress={() => goToSlide(index)}
        />
      ))}
    </View>
  );

  // عرض شريط التقدم
  const renderProgressBar = () => (
    <View style={styles.progressBarContainer}>
      <View style={styles.progressBarBackground}>
        <Animated.View
          style={[
            styles.progressBarFill,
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
        {currentIndex + 1} / {slides.length}
      </Text>
    </View>
  );

  // عرض المزايا
  const renderFeatures = (features: string[]) => (
    <View style={styles.featuresContainer}>
      {features.map((feature, index) => (
        <Animated.View
          key={index}
          style={[
            styles.featureItem,
            {
              opacity: fadeAnimation,
              transform: [{
                translateX: fadeAnimation.interpolate({
                  inputRange: [0, 1],
                  outputRange: [20, 0],
                }),
              }],
            },
          ]}
        >
          <Icon name="check-circle" size={20} color={COLORS.white} />
          <Text style={styles.featureText}>{feature}</Text>
        </Animated.View>
      ))}
    </View>
  );

  // عرض أزرار التحكم
  const renderControlButtons = () => {
    const isLastSlide = currentIndex === slides.length - 1;

    return (
      <View style={styles.controlButtonsContainer}>
        {!isLastSlide ? (
          <>
            <CustomButton
              title="التالي"
              onPress={goToNextSlide}
              variant="secondary"
              size="large"
              style={styles.nextButton}
              icon="arrow-forward"
              iconPosition="right"
            />
          </>
        ) : (
          <CustomButton
            title="ابدأ الآن"
            onPress={completeOnboarding}
            variant="secondary"
            size="large"
            fullWidth
            style={styles.startButton}
            icon="rocket-launch"
          />
        )}
      </View>
    );
  };

  const currentSlide = slides[currentIndex];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        barStyle="light-content"
        backgroundColor={currentSlide.backgroundColor}
        translucent={false}
      />

      {/* خلفية متدرجة متحركة */}
      <Animated.View
        style={[
          styles.backgroundContainer,
          {
            backgroundColor: backgroundAnimation.interpolate({
              inputRange: slides.map((_, index) => index),
              outputRange: slides.map(slide => slide.backgroundColor),
            }),
          },
        ]}
      >
        {/* رأس الشاشة */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.skipButton}
            onPress={skipOnboarding}
          >
            <Text style={styles.skipButtonText}>تخطي</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.autoPlayButton}
            onPress={toggleAutoPlay}
          >
            <Icon
              name={isAutoPlaying ? "pause" : "play-arrow"}
              size={20}
              color={COLORS.white}
            />
          </TouchableOpacity>
        </View>

        {renderProgressBar()}

        {/* محتوى الشريحة */}
        <Animated.View
          style={[
            styles.slideContainer,
            {
              opacity: slideAnimation,
              transform: [{
                translateY: slideAnimation.interpolate({
                  inputRange: [0, 1],
                  outputRange: [50, 0],
                }),
              }],
            },
          ]}
        >
          {/* منطقة الصورة */}
          <Animated.View
            style={[
              styles.imageContainer,
              { opacity: fadeAnimation },
            ]}
          >
            {currentSlide.image ? (
              <Image
                source={currentSlide.image}
                style={styles.slideImage}
                resizeMode="contain"
              />
            ) : (
              <View style={styles.placeholderImage}>
                <Icon
                  name={
                    currentIndex === 0 ? "business-center" :
                    currentIndex === 1 ? "style" :
                    currentIndex === 2 ? "qr-code" :
                    currentIndex === 3 ? "analytics" : "rocket-launch"
                  }
                  size={120}
                  color={COLORS.white}
                />
              </View>
            )}
          </Animated.View>

          {/* محتوى النص */}
          <Animated.View
            style={[
              styles.contentContainer,
              { opacity: fadeAnimation },
            ]}
          >
            <Text style={[styles.title, { color: currentSlide.textColor }]}>
              {currentSlide.title}
            </Text>

            <Text style={[styles.subtitle, { color: currentSlide.textColor }]}>
              {currentSlide.subtitle}
            </Text>

            <Text style={[styles.description, { color: currentSlide.textColor }]}>
              {currentSlide.description}
            </Text>

            {renderFeatures(currentSlide.features)}
          </Animated.View>
        </Animated.View>

        {/* التحكم في الشرائح */}
        <View style={styles.navigationContainer}>
          {/* أزرار التنقل */}
          <View style={styles.navButtonsContainer}>
            <TouchableOpacity
              style={[
                styles.navButton,
                currentIndex === 0 && styles.navButtonDisabled
              ]}
              onPress={goToPreviousSlide}
              disabled={currentIndex === 0}
            >
              <Icon
                name="chevron-left"
                size={24}
                color={currentIndex === 0 ? COLORS.whiteAlpha50 : COLORS.white}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.navButton,
                currentIndex === slides.length - 1 && styles.navButtonDisabled
              ]}
              onPress={goToNextSlide}
              disabled={currentIndex === slides.length - 1}
            >
              <Icon
                name="chevron-right"
                size={24}
                color={currentIndex === slides.length - 1 ? COLORS.whiteAlpha50 : COLORS.white}
              />
            </TouchableOpacity>
          </View>

          {renderPaginationDots()}
          {renderControlButtons()}
        </View>
      </Animated.View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  backgroundContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: 10,
  },

  skipButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: COLORS.whiteAlpha20,
    borderRadius: THEME_CONFIG.borderRadius.lg,
  },

  skipButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.white,
    fontFamily: 'Cairo-Medium',
  },

  autoPlayButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.whiteAlpha20,
    alignItems: 'center',
    justifyContent: 'center',
  },

  progressBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },

  progressBarBackground: {
    flex: 1,
    height: 4,
    backgroundColor: COLORS.whiteAlpha30,
    borderRadius: 2,
    overflow: 'hidden',
  },

  progressBarFill: {
    height: '100%',
    backgroundColor: COLORS.white,
    borderRadius: 2,
  },

  progressText: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.white,
    marginLeft: 12,
    fontFamily: 'Cairo-Medium',
  },

  slideContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  imageContainer: {
    width: screenWidth * 0.7,
    height: screenWidth * 0.7,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
  },

  slideImage: {
    width: '100%',
    height: '100%',
  },

  placeholderImage: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.whiteAlpha20,
    borderRadius: screenWidth * 0.35,
  },

  contentContainer: {
    alignItems: 'center',
    paddingHorizontal: 20,
  },

  title: {
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
    fontFamily: 'Cairo-Bold',
  },

  subtitle: {
    fontSize: 18,
    fontWeight: '500',
    textAlign: 'center',
    marginBottom: 16,
    opacity: 0.9,
    fontFamily: 'Cairo-Medium',
  },

  description: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
    opacity: 0.8,
    fontFamily: 'Cairo-Regular',
  },

  featuresContainer: {
    alignItems: 'flex-start',
    width: '100%',
  },

  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 12,
  },

  featureText: {
    fontSize: 14,
    color: COLORS.white,
    marginLeft: 8,
    fontFamily: 'Cairo-Regular',
  },

  navigationContainer: {
    paddingBottom: 40,
  },

  navButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },

  navButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.whiteAlpha30,
    alignItems: 'center',
    justifyContent: 'center',
  },

  navButtonDisabled: {
    backgroundColor: COLORS.whiteAlpha10,
  },

  paginationContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
  },

  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.whiteAlpha30,
    marginHorizontal: 4,
  },

  paginationDotActive: {
    width: 20,
    backgroundColor: COLORS.white,
  },

  controlButtonsContainer: {
    width: '100%',
  },

  nextButton: {
    alignSelf: 'center',
    minWidth: 120,
  },

  startButton: {
    backgroundColor: COLORS.white,
  },
});

export default OnboardingScreen;
