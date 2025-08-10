import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Dimensions,
  RefreshControl,
  Image,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';

// استيراد المكونات والـ hooks
import {
  CustomButton,
  LoadingSpinner,
  EmptyState,
  SearchBar,
  Modal,
} from '../../components/common';
import { useAuth, useCards, useContacts, useQR, useUI, useSync } from '../../store';
import { COLORS, THEME_CONFIG } from '../../utils/theme/colors';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface DashboardStats {
  totalCards: number;
  totalContacts: number;
  totalQRCodes: number;
  totalViews: number;
  monthlyGrowth: number;
  activeCards: number;
}

interface QuickAction {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  action: () => void;
}

interface RecentActivity {
  id: string;
  type: 'card_view' | 'contact_add' | 'qr_scan' | 'profile_update';
  title: string;
  description: string;
  time: string;
  icon: string;
  color: string;
}

const HomeScreen: React.FC = () => {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { cards, isLoading: cardsLoading } = useCards();
  const { contacts, isLoading: contactsLoading } = useContacts();
  const { qrCodes, globalAnalytics, isLoading: qrLoading } = useQR();
  const { addNotification } = useUI();
  const { syncAllData, isSyncing, lastSyncTime } = useSync();

  // حالات المكون
  const [refreshing, setRefreshing] = useState(false);
  const [isAnalyticsVisible, setIsAnalyticsVisible] = useState(false);
  const [selectedTimeRange, setSelectedTimeRange] = useState<'week' | 'month' | 'year'>('month');
  const [showQuickActionsModal, setShowQuickActionsModal] = useState(false);

  // المراجع للأنيميشن
  const headerAnimation = useRef(new Animated.Value(0)).current;
  const statsAnimation = useRef(new Animated.Value(0)).current;
  const quickActionsAnimation = useRef(new Animated.Value(0)).current;
  const recentActivityAnimation = useRef(new Animated.Value(0)).current;
  const fadeAnimation = useRef(new Animated.Value(0)).current;

  // بيانات Dashboard
  const dashboardStats: DashboardStats = {
    totalCards: cards.length,
    totalContacts: contacts.length,
    totalQRCodes: qrCodes.length,
    totalViews: cards.reduce((sum, card) => sum + (card.analytics?.totalViews || 0), 0),
    monthlyGrowth: 12.5, // يمكن حسابها من البيانات الفعلية
    activeCards: cards.filter(card => card.isActive).length,
  };

  // الإجراءات السريعة
  const quickActions: QuickAction[] = [
    {
      id: 'create_card',
      title: 'إنشاء بطاقة',
      subtitle: 'بطاقة جديدة',
      icon: 'add-card',
      color: COLORS.primary,
      action: () => navigation.navigate('CreateCard' as never),
    },
    {
      id: 'scan_qr',
      title: 'مسح QR',
      subtitle: 'مسح رمز',
      icon: 'qr-code-scanner',
      color: COLORS.accent,
      action: () => navigation.navigate('QRScanner' as never),
    },
    {
      id: 'add_contact',
      title: 'جهة اتصال',
      subtitle: 'إضافة جديد',
      icon: 'person-add',
      color: COLORS.info,
      action: () => navigation.navigate('AddContact' as never),
    },
    {
      id: 'share_profile',
      title: 'مشاركة الملف',
      subtitle: 'مشاركة سريعة',
      icon: 'share',
      color: COLORS.success,
      action: handleShareProfile,
    },
  ];

  // النشاطات الأخيرة (mock data - في التطبيق الحقيقي ستأتي من الAPI)
  const recentActivities: RecentActivity[] = [
    {
      id: '1',
      type: 'card_view',
      title: 'مشاهدة بطاقة',
      description: 'تم مشاهدة بطاقتك الشخصية 5 مرات',
      time: 'منذ ساعتين',
      icon: 'visibility',
      color: COLORS.primary,
    },
    {
      id: '2',
      type: 'contact_add',
      title: 'جهة اتصال جديدة',
      description: 'تم إضافة أحمد محمد لجهات الاتصال',
      time: 'منذ 3 ساعات',
      icon: 'person-add',
      color: COLORS.info,
    },
    {
      id: '3',
      type: 'qr_scan',
      title: 'مسح QR كود',
      description: 'تم مسح 2 رمز QR جديد',
      time: 'أمس',
      icon: 'qr-code',
      color: COLORS.accent,
    },
  ];

  // تأثيرات التحميل
  useEffect(() => {
    startIntroAnimations();
    loadDashboardData();
  }, []);

  // تشغيل الأنيميشن الأولي
  const startIntroAnimations = () => {
    Animated.sequence([
      Animated.timing(headerAnimation, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.timing(statsAnimation, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnimation, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
      Animated.stagger(100, [
        Animated.timing(quickActionsAnimation, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(recentActivityAnimation, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  };

  // تحميل بيانات Dashboard
  const loadDashboardData = async () => {
    try {
      // يمكن إضافة استدعاءات API هنا لتحميل البيانات
      console.log('Loading dashboard data...');
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    }
  };

  // معالجة التحديث
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await syncAllData();
      await loadDashboardData();

      addNotification({
        type: 'success',
        title: 'تم التحديث',
        message: 'تم تحديث البيانات بنجاح',
      });
    } catch (error) {
      addNotification({
        type: 'error',
        title: 'خطأ في التحديث',
        message: 'فشل في تحديث البيانات',
      });
    } finally {
      setRefreshing(false);
    }
  }, []);

  // مشاركة الملف الشخصي
  function handleShareProfile() {
    // في التطبيق الحقيقي، ستكون هناك آلية مشاركة فعلية
    Alert.alert(
      'مشاركة الملف الشخصي',
      'هل تريد مشاركة بطاقتك الشخصية؟',
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'مشاركة',
          onPress: () => {
            addNotification({
              type: 'info',
              title: 'تم النسخ',
              message: 'تم نسخ رابط بطاقتك للحافظة',
            });
          },
        },
      ]
    );
  }

  // عرض ترحيب شخصي
  const renderWelcomeHeader = () => {
    const currentHour = new Date().getHours();
    let greeting = 'مساء الخير';
    if (currentHour < 12) greeting = 'صباح الخير';
    else if (currentHour < 18) greeting = 'مساء الخير';
    else greeting = 'مساء الخير';

    return (
      <Animated.View
        style={[
          styles.welcomeHeader,
          {
            opacity: headerAnimation,
            transform: [{
              translateY: headerAnimation.interpolate({
                inputRange: [0, 1],
                outputRange: [-20, 0],
              }),
            }],
          },
        ]}
      >
        <View style={styles.welcomeContent}>
          <View style={styles.welcomeText}>
            <Text style={styles.greetingText}>{greeting}</Text>
            <Text style={styles.userName}>{user?.name || 'مستخدم مزيون'}</Text>
            <Text style={styles.welcomeSubtext}>
              {lastSyncTime ? `آخر تحديث: ${new Date(lastSyncTime).toLocaleTimeString('ar-SA')}` : 'مرحباً بك'}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.profileAvatar}
            onPress={() => navigation.navigate('Profile' as never)}
          >
            {user?.avatar ? (
              <Image source={{ uri: user.avatar }} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Icon name="person" size={24} color={COLORS.white} />
              </View>
            )}

            {/* نقطة الإشعارات */}
            <View style={styles.notificationBadge}>
              <Text style={styles.notificationCount}>3</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* شريط البحث */}
        <SearchBar
          placeholder="ابحث في بطاقاتك وجهات الاتصال..."
          onSearch={(query) => console.log('Search:', query)}
          style={styles.searchBar}
        />
      </Animated.View>
    );
  };

  // عرض إحصائيات سريعة
  const renderQuickStats = () => (
    <Animated.View
      style={[
        styles.statsContainer,
        {
          opacity: statsAnimation,
          transform: [{
            scale: statsAnimation.interpolate({
              inputRange: [0, 1],
              outputRange: [0.9, 1],
            }),
          }],
        },
      ]}
    >
      <TouchableOpacity
        style={[styles.statCard, styles.primaryStatCard]}
        onPress={() => setIsAnalyticsVisible(true)}
        activeOpacity={0.8}
      >
        <View style={styles.statHeader}>
          <Text style={styles.statTitle}>إجمالي المشاهدات</Text>
          <Icon name="trending-up" size={20} color={COLORS.white} />
        </View>
        <Text style={styles.statValue}>{dashboardStats.totalViews.toLocaleString('ar-EG')}</Text>
        <View style={styles.statFooter}>
          <Text style={styles.statGrowth}>+{dashboardStats.monthlyGrowth}%</Text>
          <Text style={styles.statPeriod}>هذا الشهر</Text>
        </View>
      </TouchableOpacity>

      <View style={styles.miniStatsContainer}>
        <TouchableOpacity
          style={styles.miniStatCard}
          onPress={() => navigation.navigate('Cards' as never)}
        >
          <Icon name="credit-card" size={24} color={COLORS.primary} />
          <Text style={styles.miniStatValue}>{dashboardStats.totalCards}</Text>
          <Text style={styles.miniStatLabel}>بطاقة</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.miniStatCard}
          onPress={() => navigation.navigate('Contacts' as never)}
        >
          <Icon name="contacts" size={24} color={COLORS.info} />
          <Text style={styles.miniStatValue}>{dashboardStats.totalContacts}</Text>
          <Text style={styles.miniStatLabel}>جهة اتصال</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.miniStatCard}
          onPress={() => navigation.navigate('QR' as never)}
        >
          <Icon name="qr-code" size={24} color={COLORS.accent} />
          <Text style={styles.miniStatValue}>{dashboardStats.totalQRCodes}</Text>
          <Text style={styles.miniStatLabel}>QR كود</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );

  // عرض الإجراءات السريعة
  const renderQuickActions = () => (
    <Animated.View
      style={[
        styles.quickActionsContainer,
        {
          opacity: quickActionsAnimation,
          transform: [{
            translateX: quickActionsAnimation.interpolate({
              inputRange: [0, 1],
              outputRange: [50, 0],
            }),
          }],
        },
      ]}
    >
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>إجراءات سريعة</Text>
        <TouchableOpacity
          onPress={() => setShowQuickActionsModal(true)}
          style={styles.moreButton}
        >
          <Text style={styles.moreButtonText}>المزيد</Text>
          <Icon name="chevron-right" size={20} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.quickActionsScroll}
      >
        {quickActions.map((action, index) => (
          <Animated.View
            key={action.id}
            style={[
              styles.quickActionCard,
              {
                transform: [{
                  scale: quickActionsAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.8, 1],
                  }),
                }],
              },
            ]}
          >
            <TouchableOpacity
              style={[styles.quickActionButton, { backgroundColor: action.color + '15' }]}
              onPress={action.action}
              activeOpacity={0.7}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: action.color }]}>
                <Icon name={action.icon} size={24} color={COLORS.white} />
              </View>
              <Text style={styles.quickActionTitle}>{action.title}</Text>
              <Text style={styles.quickActionSubtitle}>{action.subtitle}</Text>
            </TouchableOpacity>
          </Animated.View>
        ))}
      </ScrollView>
    </Animated.View>
  );

  // عرض النشاطات الأخيرة
  const renderRecentActivity = () => (
    <Animated.View
      style={[
        styles.recentActivityContainer,
        {
          opacity: recentActivityAnimation,
          transform: [{
            translateY: recentActivityAnimation.interpolate({
              inputRange: [0, 1],
              outputRange: [30, 0],
            }),
          }],
        },
      ]}
    >
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>النشاط الأخير</Text>
        <TouchableOpacity style={styles.moreButton}>
          <Text style={styles.moreButtonText}>عرض الكل</Text>
          <Icon name="chevron-right" size={20} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {recentActivities.length > 0 ? (
        <View style={styles.activityList}>
          {recentActivities.map((activity, index) => (
            <TouchableOpacity
              key={activity.id}
              style={styles.activityItem}
              activeOpacity={0.7}
            >
              <View style={[styles.activityIcon, { backgroundColor: activity.color + '15' }]}>
                <Icon name={activity.icon} size={20} color={activity.color} />
              </View>

              <View style={styles.activityContent}>
                <Text style={styles.activityTitle}>{activity.title}</Text>
                <Text style={styles.activityDescription}>{activity.description}</Text>
                <Text style={styles.activityTime}>{activity.time}</Text>
              </View>

              <Icon name="chevron-right" size={20} color={COLORS.textMuted} />
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        <EmptyState
          icon="history"
          title="لا توجد أنشطة"
          description="ستظهر أنشطتك الأخيرة هنا"
          size="small"
        />
      )}
    </Animated.View>
  );

  // عرض البطاقات المميزة
  const renderFeaturedCards = () => {
    const featuredCards = cards.slice(0, 3); // أول 3 بطاقات

    if (featuredCards.length === 0) {
      return null;
    }

    return (
      <Animated.View
        style={[
          styles.featuredCardsContainer,
          { opacity: fadeAnimation },
        ]}
      >
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>البطاقات المميزة</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('Cards' as never)}
            style={styles.moreButton}
          >
            <Text style={styles.moreButtonText}>عرض الكل</Text>
            <Icon name="chevron-right" size={20} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.featuredCardsScroll}
        >
          {featuredCards.map((card, index) => (
            <TouchableOpacity
              key={card.id}
              style={styles.featuredCard}
              onPress={() => navigation.navigate('CardDetails' as never, { cardId: card.id })}
              activeOpacity={0.8}
            >
              <View style={[
                styles.featuredCardHeader,
                { backgroundColor: card.customization?.backgroundColor || COLORS.primary }
              ]}>
                <Text style={styles.featuredCardTitle}>{card.name}</Text>
                <View style={styles.featuredCardBadge}>
                  <Icon name="visibility" size={12} color={COLORS.white} />
                  <Text style={styles.featuredCardViews}>
                    {card.analytics?.totalViews || 0}
                  </Text>
                </View>
              </View>

              <View style={styles.featuredCardContent}>
                <Text style={styles.featuredCardDescription} numberOfLines={2}>
                  {card.description || 'بطاقة تعريفية رقمية'}
                </Text>
                <Text style={styles.featuredCardDate}>
                  تم الإنشاء: {new Date(card.createdAt).toLocaleDateString('ar-SA')}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </Animated.View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
            title="جاري التحديث..."
            titleColor={COLORS.textSecondary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {renderWelcomeHeader()}
        {renderQuickStats()}
        {renderQuickActions()}
        {renderFeaturedCards()}
        {renderRecentActivity()}

        {/* مساحة إضافية في الأسفل */}
        <View style={styles.bottomSpacing} />
      </ScrollView>

      {/* نافذة الإجراءات السريعة الإضافية */}
      <Modal
        visible={showQuickActionsModal}
        onClose={() => setShowQuickActionsModal(false)}
        title="جميع الإجراءات"
        size="large"
        scrollable
      >
        <View style={styles.modalContent}>
          <Text style={styles.modalDescription}>
            اختر الإجراء الذي تريد تنفيذه
          </Text>

          <View style={styles.modalActionsGrid}>
            {quickActions.map((action) => (
              <TouchableOpacity
                key={action.id}
                style={styles.modalActionItem}
                onPress={() => {
                  setShowQuickActionsModal(false);
                  setTimeout(action.action, 300);
                }}
              >
                <View style={[styles.modalActionIcon, { backgroundColor: action.color }]}>
                  <Icon name={action.icon} size={20} color={COLORS.white} />
                </View>
                <Text style={styles.modalActionTitle}>{action.title}</Text>
                <Text style={styles.modalActionSubtitle}>{action.subtitle}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      {/* نافذة التحليلات */}
      <Modal
        visible={isAnalyticsVisible}
        onClose={() => setIsAnalyticsVisible(false)}
        title="إحصائيات مفصلة"
        size="large"
        scrollable
      >
        <View style={styles.analyticsContent}>
          <Text style={styles.analyticsTitle}>تحليلات الأداء</Text>

          {/* محتوى الإحصائيات المفصلة */}
          <View style={styles.analyticsGrid}>
            <View style={styles.analyticsCard}>
              <Text style={styles.analyticsCardTitle}>إجمالي البطاقات</Text>
              <Text style={styles.analyticsCardValue}>{dashboardStats.totalCards}</Text>
              <Text style={styles.analyticsCardSubtext}>
                منها {dashboardStats.activeCards} نشطة
              </Text>
            </View>

            <View style={styles.analyticsCard}>
              <Text style={styles.analyticsCardTitle}>المشاهدات</Text>
              <Text style={styles.analyticsCardValue}>
                {dashboardStats.totalViews.toLocaleString('ar-EG')}
              </Text>
              <Text style={styles.analyticsCardSubtext}>
                +{dashboardStats.monthlyGrowth}% هذا الشهر
              </Text>
            </View>
          </View>

          <CustomButton
            title="عرض تقرير مفصل"
            onPress={() => {
              setIsAnalyticsVisible(false);
              navigation.navigate('Analytics' as never);
            }}
            variant="primary"
            size="medium"
            style={styles.analyticsButton}
            icon="analytics"
          />
        </View>
      </Modal>

      {/* مؤشر التحميل للمزامنة */}
      {isSyncing && (
        <View style={styles.syncingOverlay}>
          <View style={styles.syncingContainer}>
            <LoadingSpinner size="small" color={COLORS.primary} />
            <Text style={styles.syncingText}>جاري المزامنة...</Text>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    paddingBottom: 20,
  },

  // ترحيب وهيدر
  welcomeHeader: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
  },

  welcomeContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },

  welcomeText: {
    flex: 1,
  },

  greetingText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    fontFamily: 'Cairo-Regular',
  },

  userName: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 4,
    fontFamily: 'Cairo-Bold',
  },

  welcomeSubtext: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 4,
    fontFamily: 'Cairo-Regular',
  },

  profileAvatar: {
    position: 'relative',
  },

  avatarImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },

  avatarPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  notificationBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.error,
    alignItems: 'center',
    justifyContent: 'center',
  },

  notificationCount: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.white,
    fontFamily: 'Cairo-Bold',
  },

  searchBar: {
    marginTop: 8,
  },

  // إحصائيات سريعة
  statsContainer: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },

  statCard: {
    backgroundColor: COLORS.white,
    borderRadius: THEME_CONFIG.borderRadius.lg,
    padding: 20,
    marginBottom: 16,
    shadowColor: COLORS.black,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },

  primaryStatCard: {
    backgroundColor: COLORS.primary,
  },

  statHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },

  statTitle: {
    fontSize: 14,
    color: COLORS.white,
    fontFamily: 'Cairo-Medium',
  },

  statValue: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.white,
    marginBottom: 8,
    fontFamily: 'Cairo-ExtraBold',
  },

  statFooter: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  statGrowth: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
    marginRight: 8,
    fontFamily: 'Cairo-SemiBold',
  },

  statPeriod: {
    fontSize: 12,
    color: COLORS.whiteAlpha80,
    fontFamily: 'Cairo-Regular',
  },

  miniStatsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  miniStatCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: THEME_CONFIG.borderRadius.md,
    padding: 16,
    alignItems: 'center',
    marginHorizontal: 4,
    shadowColor: COLORS.black,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },

  miniStatValue: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 8,
    fontFamily: 'Cairo-Bold',
  },

  miniStatLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    fontFamily: 'Cairo-Regular',
  },

  // إجراءات سريعة
  quickActionsContainer: {
    marginBottom: 24,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    fontFamily: 'Cairo-SemiBold',
  },

  moreButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  moreButtonText: {
    fontSize: 14,
    color: COLORS.primary,
    marginRight: 4,
    fontFamily: 'Cairo-Medium',
  },

  quickActionsScroll: {
    paddingLeft: 20,
    paddingRight: 8,
  },

  quickActionCard: {
    marginRight: 12,
  },

  quickActionButton: {
    width: 120,
    padding: 16,
    borderRadius: THEME_CONFIG.borderRadius.lg,
    alignItems: 'center',
  },

  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },

  quickActionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 4,
    fontFamily: 'Cairo-SemiBold',
  },

  quickActionSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontFamily: 'Cairo-Regular',
  },

  // بطاقات مميزة
  featuredCardsContainer: {
    marginBottom: 24,
  },

  featuredCardsScroll: {
    paddingLeft: 20,
    paddingRight: 8,
  },

  featuredCard: {
    width: 200,
    backgroundColor: COLORS.white,
    borderRadius: THEME_CONFIG.borderRadius.lg,
    marginRight: 12,
    overflow: 'hidden',
    shadowColor: COLORS.black,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },

  featuredCardHeader: {
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  featuredCardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
    flex: 1,
    fontFamily: 'Cairo-SemiBold',
  },

  featuredCardBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.whiteAlpha20,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },

  featuredCardViews: {
    fontSize: 10,
    color: COLORS.white,
    marginLeft: 4,
    fontFamily: 'Cairo-Medium',
  },

  featuredCardContent: {
    padding: 16,
  },

  featuredCardDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 8,
    fontFamily: 'Cairo-Regular',
  },

  featuredCardDate: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontFamily: 'Cairo-Regular',
  },

  // نشاط أخير
  recentActivityContainer: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },

  activityList: {},

  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: 16,
    marginBottom: 8,
    borderRadius: THEME_CONFIG.borderRadius.md,
    shadowColor: COLORS.black,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },

  activityIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  activityContent: {
    flex: 1,
  },

  activityTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
    fontFamily: 'Cairo-SemiBold',
  },

  activityDescription: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 4,
    fontFamily: 'Cairo-Regular',
  },

  activityTime: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontFamily: 'Cairo-Regular',
  },

  // النوافذ المنبثقة
  modalContent: {
    padding: 20,
  },

  modalDescription: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
    fontFamily: 'Cairo-Regular',
  },

  modalActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  modalActionItem: {
    width: '48%',
    alignItems: 'center',
    padding: 16,
    marginBottom: 16,
    backgroundColor: COLORS.gray50,
    borderRadius: THEME_CONFIG.borderRadius.md,
  },

  modalActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },

  modalActionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 4,
    fontFamily: 'Cairo-SemiBold',
  },

  modalActionSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontFamily: 'Cairo-Regular',
  },

  // تحليلات
  analyticsContent: {
    padding: 20,
  },

  analyticsTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 24,
    fontFamily: 'Cairo-Bold',
  },

  analyticsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },

  analyticsCard: {
    flex: 1,
    backgroundColor: COLORS.gray50,
    padding: 16,
    borderRadius: THEME_CONFIG.borderRadius.md,
    alignItems: 'center',
    marginHorizontal: 4,
  },

  analyticsCardTitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 8,
    fontFamily: 'Cairo-Regular',
  },

  analyticsCardValue: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
    fontFamily: 'Cairo-Bold',
  },

  analyticsCardSubtext: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
    fontFamily: 'Cairo-Regular',
  },

  analyticsButton: {
    marginTop: 16,
  },

  // مزامنة
  syncingOverlay: {
    position: 'absolute',
    top: 80,
    right: 20,
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: THEME_CONFIG.borderRadius.md,
    shadowColor: COLORS.black,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },

  syncingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  syncingText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginLeft: 8,
    fontFamily: 'Cairo-Regular',
  },

  bottomSpacing: {
    height: 40,
  },
});

export default HomeScreen;
