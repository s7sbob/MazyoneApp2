import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// استيراد الشاشات
import SplashScreen from '../screens/SplashScreen';
import OnboardingScreen from '../screens/auth/OnboardingScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';
import EmailVerificationScreen from '../screens/auth/EmailVerificationScreen';
import MainTabsNavigator from './MainTabsNavigator';

// استيراد المكونات والـ hooks
import { useAuth, useUI, useStore } from '../store';
import { COLORS } from '../utils/theme/colors';

const Stack = createNativeStackNavigator();

interface NavigationState {
  isLoading: boolean;
  isAuthenticated: boolean;
  onboardingCompleted: boolean;
}

const AppNavigator: React.FC = () => {
  const { user, isAuthenticated, token } = useAuth();
  const { theme } = useUI();
  const { isInitialized } = useStore();

  // حالات التنقل
  const [navigationState, setNavigationState] = useState<NavigationState>({
    isLoading: true,
    isAuthenticated: false,
    onboardingCompleted: false,
  });

  // تحديد حالة التنقل عند التحميل
  useEffect(() => {
    determineInitialRoute();
  }, [isInitialized, isAuthenticated, token]);

  // تحديد المسار الأولي
  const determineInitialRoute = async () => {
    try {
      // انتظار تهيئة التطبيق
      if (!isInitialized) {
        return;
      }

      // فحص إكمال التعريف
      const onboardingStatus = await AsyncStorage.getItem('onboarding_completed');
      const onboardingCompleted = onboardingStatus === 'true';

      // تحديث حالة التنقل
      setNavigationState({
        isLoading: false,
        isAuthenticated: isAuthenticated && !!token,
        onboardingCompleted,
      });

    } catch (error) {
      console.error('Navigation determination error:', error);

      // حالة الأمان - إعادة تعيين للبداية
      setNavigationState({
        isLoading: false,
        isAuthenticated: false,
        onboardingCompleted: false,
      });
    }
  };

  // تكوين الثيم للتنقل
  const navigationTheme = {
    dark: theme === 'dark',
    colors: {
      primary: COLORS.primary,
      background: theme === 'dark' ? COLORS.gray900 : COLORS.white,
      card: theme === 'dark' ? COLORS.gray800 : COLORS.white,
      text: theme === 'dark' ? COLORS.white : COLORS.textPrimary,
      border: theme === 'dark' ? COLORS.gray700 : COLORS.border,
      notification: COLORS.error,
    },
  };

  // عرض شاشة التحميل
  if (navigationState.isLoading) {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      <StatusBar
        barStyle={theme === 'dark' ? 'light-content' : 'dark-content'}
        backgroundColor={theme === 'dark' ? COLORS.gray900 : COLORS.white}
        translucent={false}
      />

      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          animationDuration: 300,
        }}
      >
        {!navigationState.onboardingCompleted ? (
          // مسار التعريف بالتطبيق
          <Stack.Screen
            name="Onboarding"
            component={OnboardingScreen}
            options={{ gestureEnabled: false }}
          />
        ) : !navigationState.isAuthenticated ? (
          // مسار المصادقة
          <Stack.Group>
            <Stack.Screen
              name="Login"
              component={LoginScreen}
              options={{ gestureEnabled: false }}
            />
            <Stack.Screen
              name="Register"
              component={RegisterScreen}
              options={{
                animation: 'slide_from_bottom',
                presentation: 'card',
              }}
            />
            <Stack.Screen
              name="ForgotPassword"
              component={ForgotPasswordScreen}
              options={{
                animation: 'fade',
              }}
            />
            <Stack.Screen
              name="EmailVerification"
              component={EmailVerificationScreen}
              options={{
                animation: 'slide_from_right',
                gestureEnabled: false,
              }}
            />
          </Stack.Group>
        ) : (
          // مسار التطبيق الرئيسي
          <Stack.Screen
            name="MainTabs"
            component={MainTabsNavigator}
            options={{ gestureEnabled: false }}
          />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
