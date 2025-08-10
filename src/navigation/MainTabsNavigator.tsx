import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
  Platform,
  BackHandler,
} from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useNavigation, useNavigationState } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// استيراد الشاشات
import HomeScreen from '../screens/main/HomeScreen';
import CardsScreen from '../screens/main/CardsScreen';
import ContactsScreen from '../screens/contacts/ContactsScreen';
import QRScreen from '../screens/main/QRScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';

// استيراد المكونات والـ hooks
import { useAuth, useUI, useStore } from '../store';
import { COLORS, THEME_CONFIG } from '../utils/theme/colors';

const { width: screenWidth } = Dimensions.get('window');
const Tab = createBottomTabNavigator();

interface TabConfig {
  name: string;
  component: React.ComponentType<any>;
  icon: string;
  activeIcon?: string;
  label: string;
  badge?: number;
  color: string;
  showNotification?: boolean;
}

interface CustomTabBarProps {
  state: any;
  descriptors: any;
  navigation: any;
}

const MainTabsNavigator: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const { theme, notifications } = useUI();
  const { isOnline } = useStore();
  const insets = useSafeAreaInsets();

  // حالات المكون
  const [activeTab, setActiveTab] = useState(0);
  const [tabAnimations] = useState(() =>
    Array.from({ length: 5 }, () => new Animated.Value(0))
  );

  // تكوين التبويبات
  const tabsConfig: TabConfig[] = [
    {
      name: 'Home',
      component: HomeScreen,
      icon: 'home',
      activeIcon: 'home',
      label: 'الرئيسية',
      color: COLORS.primary,
    },
    {
      name: 'Cards',
      component: CardsScreen,
      icon: 'credit-card',
      activeIcon: 'credit-card',
      label: 'البطاقات',
      badge: user?.cards?.length || 0,
      color: COLORS.secondary,
    },
    {
      name: 'QR',
      component: QRScreen,
      icon: 'qr-code-scanner',
      activeIcon: 'qr-code-scanner',
      label: 'QR كود',
      color: COLORS.accent,
    },
    {
      name: 'Contacts',
      component: ContactsScreen,
      icon: 'contacts',
      activeIcon: 'contacts',
      label: 'جهات الاتصال',
      badge: user?.contacts?.length || 0,
      color: COLORS.info,
    },
    {
      name: 'Profile',
      component: ProfileScreen,
      icon: 'person',
      activeIcon: 'person',
      label: 'الملف الشخصي',
      showNotification: notifications.filter(n => !n.read).length > 0,
      color: COLORS.textPrimary,
    },
  ];

  // تأثيرات التحميل
  useEffect(() => {
    if (!isAuthenticated) {
      // إعادة توجيه للدخول إذا لم يكن مسجل الدخول
      return;
    }

    // تشغيل أنيميشن التبويبات
    animateTabsIn();

    // إعداد معالج زر الرجوع
    const backHandler = BackHandler.addEventListener('hardwareBackPress', handleBackPress);
    return () => backHandler.remove();
  }, []);

  // أنيميشن ظهور التبويبات
  const animateTabsIn = () => {
    const animations = tabAnimations.map((anim, index) =>
      Animated.timing(anim, {
        toValue: 1,
        duration: 300,
        delay: index * 100,
        useNativeDriver: true,
      })
    );

    Animated.stagger(100, animations).start();
  };

  // معالجة زر الرجوع
  const handleBackPress = () => {
    if (activeTab !== 0) {
      setActiveTab(0);
      return true;
    }
    return false;
  };

  // شريط التبويبات المخصص
  const CustomTabBar: React.FC<CustomTabBarProps> = ({ state, descriptors, navigation }) => {
    return (
      <View style={[
        styles.tabBarContainer,
        {
          paddingBottom: insets.bottom + 10,
          backgroundColor: theme === 'dark' ? COLORS.gray900 : COLORS.white,
        }
      ]}>
        {/* خط علوي */}
        <View style={styles.tabBarTopLine} />

        {/* مؤشر الاتصال */}
        {!isOnline && (
          <View style={styles.offlineIndicator}>
            <Icon name="wifi-off" size={14} color={COLORS.error} />
            <Text style={styles.offlineText}>غير متصل</Text>
          </View>
        )}

        <View style={styles.tabBarContent}>
          {state.routes.map((route: any, index: number) => {
            const { options } = descriptors[route.key];
            const tabConfig = tabsConfig[index];
            const isFocused = state.index === index;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                setActiveTab(index);

                // أنيميشن النقر
                Animated.sequence([
                  Animated.timing(tabAnimations[index], {
                    toValue: 0.8,
                    duration: 100,
                    useNativeDriver: true,
                  }),
                  Animated.timing(tabAnimations[index], {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: true,
                  }),
                ]).start();

                navigation.navigate(route.name);
              }
            };

            const onLongPress = () => {
              navigation.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            return (
              <TouchableOpacity
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel}
                testID={options.tabBarTestID}
                onPress={onPress}
                onLongPress={onLongPress}
                style={styles.tabButton}
                activeOpacity={0.7}
              >
                <Animated.View
                  style={[
                    styles.tabButtonContent,
                    {
                      transform: [{ scale: tabAnimations[index] }],
                    },
                  ]}
                >
                  {/* مؤشر التبويب النشط */}
                  {isFocused && (
                    <Animated.View
                      style={[
                        styles.activeTabIndicator,
                        { backgroundColor: tabConfig.color },
                      ]}
                    />
                  )}

                  {/* أيقونة التبويب */}
                  <View style={styles.tabIconContainer}>
                    <Icon
                      name={isFocused ? (tabConfig.activeIcon || tabConfig.icon) : tabConfig.icon}
                      size={24}
                      color={isFocused ? tabConfig.color : COLORS.textMuted}
                    />

                    {/* شارة العدد */}
                    {tabConfig.badge && tabConfig.badge > 0 && (
                      <View style={styles.badge}>
                        <Text style={styles.badgeText}>
                          {tabConfig.badge > 99 ? '99+' : tabConfig.badge}
                        </Text>
                      </View>
                    )}

                    {/* نقطة الإشعار */}
                    {tabConfig.showNotification && (
                      <View style={styles.notificationDot} />
                    )}
                  </View>

                  {/* تسمية التبويب */}
                  <Text
                    style={[
                      styles.tabLabel,
                      {
                        color: isFocused ? tabConfig.color : COLORS.textMuted,
                        fontWeight: isFocused ? '600' : '400',
                      },
                    ]}
                  >
                    {tabConfig.label}
                  </Text>

                  {/* تأثير النقر */}
                  {isFocused && (
                    <Animated.View
                      style={[
                        styles.rippleEffect,
                        { backgroundColor: tabConfig.color + '20' },
                      ]}
                    />
                  )}
                </Animated.View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* مؤشر الصفحة */}
        <View style={styles.pageIndicatorContainer}>
          <Animated.View
            style={[
              styles.pageIndicator,
              {
                left: `${(activeTab * 20)}%`,
                backgroundColor: tabsConfig[activeTab]?.color || COLORS.primary,
              },
            ]}
          />
        </View>
      </View>
    );
  };

  // عرض رسالة عدم المصادقة
  if (!isAuthenticated) {
    return (
      <View style={styles.unauthenticatedContainer}>
        <Icon name="lock" size={60} color={COLORS.textMuted} />
        <Text style={styles.unauthenticatedText}>
          يرجى تسجيل الدخول للمتابعة
        </Text>
      </View>
    );
  }

  return (
    <Tab.Navigator
      tabBar={CustomTabBar}
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: Platform.OS === 'android',
      }}
      initialRouteName="Home"
      backBehavior="initialRoute"
    >
      {tabsConfig.map(tab => (
        <Tab.Screen
          key={tab.name}
          name={tab.name}
          component={tab.component}
          options={{
            tabBarLabel: tab.label,
            tabBarAccessibilityLabel: `تبويب ${tab.label}`,
          }}
        />
      ))}
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  tabBarContainer: {
    backgroundColor: COLORS.white,
    borderTopWidth: 0,
    elevation: 20,
    shadowColor: COLORS.black,
    shadowOffset: {
      width: 0,
      height: -4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    position: 'relative',
  },

  tabBarTopLine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: COLORS.border,
  },

  offlineIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: COLORS.errorAlpha10,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: THEME_CONFIG.borderRadius.sm,
  },

  offlineText: {
    fontSize: 11,
    color: COLORS.error,
    marginLeft: 4,
    fontFamily: 'Cairo-Medium',
  },

  tabBarContent: {
    flexDirection: 'row',
    paddingTop: 12,
    paddingHorizontal: 8,
  },

  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    position: 'relative',
  },

  tabButtonContent: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    width: '100%',
  },

  activeTabIndicator: {
    position: 'absolute',
    top: -20,
    width: 30,
    height: 3,
    borderRadius: 2,
  },

  tabIconContainer: {
    position: 'relative',
    marginBottom: 4,
  },

  badge: {
    position: 'absolute',
    top: -8,
    right: -12,
    backgroundColor: COLORS.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: COLORS.white,
  },

  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.white,
    fontFamily: 'Cairo-Bold',
  },

  notificationDot: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.error,
    borderWidth: 1,
    borderColor: COLORS.white,
  },

  tabLabel: {
    fontSize: 11,
    textAlign: 'center',
    fontFamily: 'Cairo-Regular',
  },

  rippleEffect: {
    position: 'absolute',
    width: 50,
    height: 50,
    borderRadius: 25,
    top: -10,
  },

  pageIndicatorContainer: {
    position: 'relative',
    height: 4,
    marginTop: 8,
    marginHorizontal: 20,
  },

  pageIndicator: {
    position: 'absolute',
    width: '20%',
    height: '100%',
    borderRadius: 2,
  },

  unauthenticatedContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
    paddingHorizontal: 40,
  },

  unauthenticatedText: {
    fontSize: 18,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 20,
    fontFamily: 'Cairo-Regular',
  },
});

export default MainTabsNavigator;
