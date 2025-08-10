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
  FlatList,
  Alert,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';

// استيراد المكونات والـ hooks
import {
  CustomButton,
  CustomInput,
  LoadingSpinner,
  EmptyState,
  SearchBar,
  Modal,
  Header,
} from '../../components/common';
import { useCards, useAuth, useUI, useSync } from '../../store';
import { COLORS, THEME_CONFIG } from '../../utils/theme/colors';
import { Card, CardTemplate } from '../../types';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface FilterOptions {
  status: 'all' | 'active' | 'inactive';
  template: string | null;
  sortBy: 'date' | 'name' | 'views' | 'template';
  sortOrder: 'asc' | 'desc';
}

interface ViewMode {
  type: 'grid' | 'list' | 'carousel';
  columns: number;
}

const CardsScreen: React.FC = () => {
  const navigation = useNavigation();
  const { user } = useAuth();
  const {
    cards,
    selectedCard,
    templates,
    isLoading,
    isCreating,
    isUpdating,
    isDeleting,
    loadUserCards,
    createCard,
    updateCard,
    deleteCard,
    duplicateCard,
    toggleCardStatus,
    setSelectedCard,
    loadCardAnalytics,
  } = useCards();
  const { addNotification } = useUI();
  const { syncAllData } = useSync();

  // حالات المكون
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredCards, setFilteredCards] = useState<Card[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [showSortModal, setShowSortModal] = useState(false);
  const [showCardOptions, setShowCardOptions] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedCards, setSelectedCards] = useState<string[]>([]);

  // إعدادات العرض والتصفية
  const [viewMode, setViewMode] = useState<ViewMode>({
    type: 'grid',
    columns: 2,
  });
  const [filterOptions, setFilterOptions] = useState<FilterOptions>({
    status: 'all',
    template: null,
    sortBy: 'date',
    sortOrder: 'desc',
  });

  // المراجع للأنيميشن
  const headerAnimation = useRef(new Animated.Value(0)).current;
  const cardsAnimation = useRef(new Animated.Value(0)).current;
  const fabAnimation = useRef(new Animated.Value(0)).current;
  const selectionAnimation = useRef(new Animated.Value(0)).current;

  // تأثيرات التحميل
  useEffect(() => {
    startIntroAnimations();
    loadInitialData();
  }, []);

  // تحديث البطاقات المفلترة عند التغيير
  useEffect(() => {
    applyFiltersAndSort();
  }, [cards, searchQuery, filterOptions]);

  // إدارة وضع التحديد
  useEffect(() => {
    if (isSelectionMode) {
      Animated.spring(selectionAnimation, {
        toValue: 1,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.spring(selectionAnimation, {
        toValue: 0,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }).start();
      setSelectedCards([]);
    }
  }, [isSelectionMode]);

  // تركيز على الشاشة
  useFocusEffect(
    useCallback(() => {
      refreshCards();
    }, [])
  );

  // تشغيل الأنيميشن الأولي
  const startIntroAnimations = () => {
    Animated.sequence([
      Animated.timing(headerAnimation, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.timing(cardsAnimation, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(fabAnimation, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  };

  // تحميل البيانات الأولية
  const loadInitialData = async () => {
    try {
      await loadUserCards();
    } catch (error) {
      console.error('Failed to load cards:', error);
    }
  };

  // تحديث البطاقات
  const refreshCards = async () => {
    try {
      await loadUserCards(true);
    } catch (error) {
      console.error('Failed to refresh cards:', error);
    }
  };

  // معالجة التحديث
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        syncAllData(),
        refreshCards(),
      ]);

      addNotification({
        type: 'success',
        title: 'تم التحديث',
        message: 'تم تحديث البطاقات بنجاح',
      });
    } catch (error) {
      addNotification({
        type: 'error',
        title: 'خطأ في التحديث',
        message: 'فشل في تحديث البطاقات',
      });
    } finally {
      setRefreshing(false);
    }
  }, []);

  // تطبيق الفلاتر والترتيب
  const applyFiltersAndSort = () => {
    let filtered = [...cards];

    // تطبيق البحث
    if (searchQuery.trim()) {
      filtered = filtered.filter(card =>
        card.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        card.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        card.company?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // تطبيق فلتر الحالة
    if (filterOptions.status !== 'all') {
      filtered = filtered.filter(card =>
        filterOptions.status === 'active' ? card.isActive : !card.isActive
      );
    }

    // تطبيق فلتر القالب
    if (filterOptions.template) {
      filtered = filtered.filter(card => card.templateId === filterOptions.template);
    }

    // تطبيق الترتيب
    filtered.sort((a, b) => {
      let comparison = 0;

      switch (filterOptions.sortBy) {
        case 'name':
          comparison = a.name.localeCompare(b.name, 'ar');
          break;
        case 'date':
          comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
        case 'views':
          comparison = (a.analytics?.totalViews || 0) - (b.analytics?.totalViews || 0);
          break;
        case 'template':
          const templateA = templates.find(t => t.id === a.templateId)?.name || '';
          const templateB = templates.find(t => t.id === b.templateId)?.name || '';
          comparison = templateA.localeCompare(templateB, 'ar');
          break;
      }

      return filterOptions.sortOrder === 'asc' ? comparison : -comparison;
    });

    setFilteredCards(filtered);
  };

  // إنشاء بطاقة جديدة
  const handleCreateCard = async (cardData: Partial<Card>) => {
    try {
      const newCard = await createCard(cardData);
      if (newCard) {
        addNotification({
          type: 'success',
          title: 'تم الإنشاء',
          message: 'تم إنشاء البطاقة بنجاح',
        });

        setShowCreateModal(false);
        navigation.navigate('CardEditor' as never, { cardId: newCard.id });
      }
    } catch (error) {
      console.error('Create card error:', error);
    }
  };

  // حذف بطاقة
  const handleDeleteCard = (cardId: string) => {
    const card = cards.find(c => c.id === cardId);
    if (!card) return;

    Alert.alert(
      'حذف البطاقة',
      `هل تريد حذف بطاقة "${card.name}"؟\nهذا الإجراء لا يمكن التراجع عنه.`,
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'حذف',
          style: 'destructive',
          onPress: async () => {
            const success = await deleteCard(cardId);
            if (success) {
              addNotification({
                type: 'success',
                title: 'تم الحذف',
                message: 'تم حذف البطاقة بنجاح',
              });
            }
          },
        },
      ]
    );
  };

  // نسخ بطاقة
  const handleDuplicateCard = async (cardId: string) => {
    try {
      const duplicatedCard = await duplicateCard(cardId);
      if (duplicatedCard) {
        addNotification({
          type: 'success',
          title: 'تم النسخ',
          message: 'تم نسخ البطاقة بنجاح',
        });
      }
    } catch (error) {
      console.error('Duplicate card error:', error);
    }
  };

  // مشاركة بطاقة
  const handleShareCard = async (card: Card) => {
    try {
      const shareUrl = `https://mazyone.com/card/${card.id}`;
      const shareContent = {
        message: `تحقق من بطاقتي الرقمية: ${card.name}`,
        url: shareUrl,
      };

      await Share.share(shareContent);
    } catch (error) {
      console.error('Share card error:', error);
    }
  };

  // تبديل حالة البطاقة
  const handleToggleStatus = async (cardId: string) => {
    try {
      const success = await toggleCardStatus(cardId);
      if (success) {
        const card = cards.find(c => c.id === cardId);
        addNotification({
          type: 'info',
          title: 'تم التغيير',
          message: `تم ${card?.isActive ? 'إلغاء تفعيل' : 'تفعيل'} البطاقة`,
        });
      }
    } catch (error) {
      console.error('Toggle status error:', error);
    }
  };

  // إدارة التحديد
  const toggleCardSelection = (cardId: string) => {
    setSelectedCards(prev =>
      prev.includes(cardId)
        ? prev.filter(id => id !== cardId)
        : [...prev, cardId]
    );
  };

  const selectAllCards = () => {
    setSelectedCards(filteredCards.map(card => card.id));
  };

  const clearSelection = () => {
    setSelectedCards([]);
    setIsSelectionMode(false);
  };

  // عمليات مجمعة
  const handleBulkDelete = () => {
    Alert.alert(
      'حذف متعدد',
      `هل تريد حذف ${selectedCards.length} بطاقة؟`,
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'حذف',
          style: 'destructive',
          onPress: async () => {
            // تنفيذ الحذف المتعدد
            for (const cardId of selectedCards) {
              await deleteCard(cardId);
            }

            addNotification({
              type: 'success',
              title: 'تم الحذف',
              message: `تم حذف ${selectedCards.length} بطاقة`,
            });

            clearSelection();
          },
        },
      ]
    );
  };

  // عرض بطاقة واحدة
  const renderCard = ({ item: card, index }: { item: Card; index: number }) => {
    const isSelected = selectedCards.includes(card.id);
    const template = templates.find(t => t.id === card.templateId);

    return (
      <Animated.View
        style={[
          styles.cardContainer,
          viewMode.type === 'list' ? styles.cardListContainer : styles.cardGridContainer,
          {
            opacity: cardsAnimation,
            transform: [{
              translateY: cardsAnimation.interpolate({
                inputRange: [0, 1],
                outputRange: [50, 0],
              }),
            }],
          },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.cardWrapper,
            isSelected && styles.cardSelected,
          ]}
          onPress={() => {
            if (isSelectionMode) {
              toggleCardSelection(card.id);
            } else {
              setSelectedCard(card);
              navigation.navigate('CardDetails' as never, { cardId: card.id });
            }
          }}
          onLongPress={() => {
            if (!isSelectionMode) {
              setIsSelectionMode(true);
              toggleCardSelection(card.id);
            }
          }}
          activeOpacity={0.8}
        >
          {/* تحديد متعدد */}
          {isSelectionMode && (
            <Animated.View
              style={[
                styles.selectionOverlay,
                {
                  opacity: selectionAnimation,
                  transform: [{
                    scale: selectionAnimation,
                  }],
                },
              ]}
            >
              <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                {isSelected && (
                  <Icon name="check" size={16} color={COLORS.white} />
                )}
              </View>
            </Animated.View>
          )}

          {/* معاينة البطاقة */}
          <View
            style={[
              styles.cardPreview,
              {
                backgroundColor: card.customization?.backgroundColor || template?.customization?.backgroundColor || COLORS.primary
              }
            ]}
          >
            <View style={styles.cardHeader}>
              <Text style={styles.cardName} numberOfLines={1}>
                {card.name}
              </Text>
              <View style={[
                styles.statusBadge,
                { backgroundColor: card.isActive ? COLORS.success : COLORS.error }
              ]}>
                <Text style={styles.statusText}>
                  {card.isActive ? 'نشط' : 'معطل'}
                </Text>
              </View>
            </View>

            <Text style={styles.cardCompany} numberOfLines={1}>
              {card.company || 'غير محدد'}
            </Text>

            <View style={styles.cardFooter}>
              <View style={styles.cardStats}>
                <Icon name="visibility" size={14} color={COLORS.whiteAlpha80} />
                <Text style={styles.cardViews}>
                  {card.analytics?.totalViews || 0}
                </Text>
              </View>

              <Text style={styles.cardDate}>
                {new Date(card.createdAt).toLocaleDateString('ar-SA')}
              </Text>
            </View>
          </View>

          {/* معلومات إضافية في وضع القائمة */}
          {viewMode.type === 'list' && (
            <View style={styles.cardListInfo}>
              <Text style={styles.cardDescription} numberOfLines={2}>
                {card.description || 'لا يوجد وصف'}
              </Text>

              <View style={styles.cardListStats}>
                <View style={styles.statItem}>
                  <Icon name="remove-red-eye" size={16} color={COLORS.textMuted} />
                  <Text style={styles.statText}>
                    {card.analytics?.totalViews || 0} مشاهدة
                  </Text>
                </View>

                <View style={styles.statItem}>
                  <Icon name="share" size={16} color={COLORS.textMuted} />
                  <Text style={styles.statText}>
                    {card.analytics?.totalShares || 0} مشاركة
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* أزرار سريعة */}
          {!isSelectionMode && (
            <View style={styles.quickActions}>
              <TouchableOpacity
                style={styles.quickActionButton}
                onPress={() => handleShareCard(card)}
              >
                <Icon name="share" size={16} color={COLORS.primary} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickActionButton}
                onPress={() => {
                  setSelectedCard(card);
                  navigation.navigate('CardEditor' as never, { cardId: card.id });
                }}
              >
                <Icon name="edit" size={16} color={COLORS.info} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickActionButton}
                onPress={() => {
                  setSelectedCard(card);
                  setShowCardOptions(true);
                }}
              >
                <Icon name="more-vert" size={16} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>
          )}
        </TouchableOpacity>
      </Animated.View>
    );
  };

  // عرض شريط البحث والفلاتر
  const renderSearchAndFilters = () => (
    <Animated.View
      style={[
        styles.searchContainer,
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
      <SearchBar
        placeholder="ابحث في البطاقات..."
        value={searchQuery}
        onSearch={setSearchQuery}
        style={styles.searchBar}
      />

      <View style={styles.filtersRow}>
        <TouchableOpacity
          style={[styles.filterButton, showFilters && styles.filterButtonActive]}
          onPress={() => setShowFilters(!showFilters)}
        >
          <Icon
            name="filter-list"
            size={20}
            color={showFilters ? COLORS.white : COLORS.textSecondary}
          />
          <Text style={[
            styles.filterButtonText,
            showFilters && styles.filterButtonTextActive
          ]}>
            تصفية
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.sortButton}
          onPress={() => setShowSortModal(true)}
        >
          <Icon name="sort" size={20} color={COLORS.textSecondary} />
          <Text style={styles.sortButtonText}>ترتيب</Text>
        </TouchableOpacity>

        <View style={styles.viewModeButtons}>
          <TouchableOpacity
            style={[
              styles.viewModeButton,
              viewMode.type === 'grid' && styles.viewModeButtonActive
            ]}
            onPress={() => setViewMode({ type: 'grid', columns: 2 })}
          >
            <Icon
              name="grid-view"
              size={18}
              color={viewMode.type === 'grid' ? COLORS.primary : COLORS.textMuted}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.viewModeButton,
              viewMode.type === 'list' && styles.viewModeButtonActive
            ]}
            onPress={() => setViewMode({ type: 'list', columns: 1 })}
          >
            <Icon
              name="view-list"
              size={18}
              color={viewMode.type === 'list' ? COLORS.primary : COLORS.textMuted}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* شريط المعلومات */}
      <View style={styles.infoBar}>
        <Text style={styles.cardsCount}>
          {filteredCards.length} من {cards.length} بطاقة
        </Text>

        {filterOptions.status !== 'all' && (
          <View style={styles.activeFilter}>
            <Text style={styles.activeFilterText}>
              {filterOptions.status === 'active' ? 'البطاقات النشطة' : 'البطاقات المعطلة'}
            </Text>
            <TouchableOpacity
              onPress={() => setFilterOptions(prev => ({ ...prev, status: 'all' }))}
            >
              <Icon name="close" size={16} color={COLORS.error} />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </Animated.View>
  );

  // عرض شريط التحديد المتعدد
  const renderSelectionToolbar = () => {
    if (!isSelectionMode) return null;

    return (
      <Animated.View
        style={[
          styles.selectionToolbar,
          {
            opacity: selectionAnimation,
            transform: [{
              translateY: selectionAnimation.interpolate({
                inputRange: [0, 1],
                outputRange: [-60, 0],
              }),
            }],
          },
        ]}
      >
        <View style={styles.selectionInfo}>
          <Text style={styles.selectionCount}>
            {selectedCards.length} محدد
          </Text>
          <TouchableOpacity onPress={selectAllCards}>
            <Text style={styles.selectAllText}>تحديد الكل</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.selectionActions}>
          <TouchableOpacity
            style={styles.selectionAction}
            onPress={handleBulkDelete}
            disabled={selectedCards.length === 0}
          >
            <Icon name="delete" size={20} color={COLORS.error} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.selectionAction}
            onPress={clearSelection}
          >
            <Icon name="close" size={20} color={COLORS.textMuted} />
          </TouchableOpacity>
        </View>
      </Animated.View>
    );
  };

  // عرض زر الإضافة العائم
  const renderFloatingActionButton = () => (
    <Animated.View
      style={[
        styles.fabContainer,
        {
          opacity: fabAnimation,
          transform: [{
            scale: fabAnimation,
          }],
        },
      ]}
    >
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setShowCreateModal(true)}
        activeOpacity={0.8}
      >
        <Icon name="add" size={24} color={COLORS.white} />
      </TouchableOpacity>
    </Animated.View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <Header
        title="البطاقات"
        showBack={false}
        rightAction={{
          icon: 'search',
          onPress: () => {/* تبديل البحث */},
        }}
      />

      {renderSearchAndFilters()}
      {renderSelectionToolbar()}

      {/* قائمة البطاقات */}
      <View style={styles.cardsContainer}>
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <LoadingSpinner size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>جاري تحميل البطاقات...</Text>
          </View>
        ) : filteredCards.length === 0 ? (
          <EmptyState
            icon="credit-card"
            title="لا توجد بطاقات"
            description={
              searchQuery.trim()
                ? "لم نجد بطاقات تطابق البحث"
                : "أنشئ بطاقتك الأولى لتبدأ"
            }
            actionButton={{
              title: "إنشاء بطاقة جديدة",
              onPress: () => setShowCreateModal(true),
            }}
          />
        ) : (
          <FlatList
            data={filteredCards}
            renderItem={renderCard}
            keyExtractor={(item) => item.id}
            numColumns={viewMode.columns}
            key={`${viewMode.type}-${viewMode.columns}`} // إعادة تشغيل عند تغيير العرض
            contentContainerStyle={styles.cardsList}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[COLORS.primary]}
                tintColor={COLORS.primary}
              />
            }
            onScroll={Animated.event(
              [{ nativeEvent: { contentOffset: { y: cardsAnimation } } }],
              { useNativeDriver: false }
            )}
          />
        )}
      </View>

      {renderFloatingActionButton()}

      {/* نافذة إنشاء بطاقة جديدة */}
      <Modal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="إنشاء بطاقة جديدة"
        size="large"
        scrollable
      >
        <CreateCardForm
          onSubmit={handleCreateCard}
          onCancel={() => setShowCreateModal(false)}
          templates={templates}
        />
      </Modal>

      {/* نافذة خيارات البطاقة */}
      <Modal
        visible={showCardOptions}
        onClose={() => setShowCardOptions(false)}
        title="خيارات البطاقة"
        size="medium"
      >
        {selectedCard && (
          <CardOptionsMenu
            card={selectedCard}
            onEdit={() => {
              setShowCardOptions(false);
              navigation.navigate('CardEditor' as never, { cardId: selectedCard.id });
            }}
            onDuplicate={() => {
              setShowCardOptions(false);
              handleDuplicateCard(selectedCard.id);
            }}
            onToggleStatus={() => {
              setShowCardOptions(false);
              handleToggleStatus(selectedCard.id);
            }}
            onDelete={() => {
              setShowCardOptions(false);
              handleDeleteCard(selectedCard.id);
            }}
            onShare={() => {
              setShowCardOptions(false);
              handleShareCard(selectedCard);
            }}
          />
        )}
      </Modal>

      {/* نافذة الترتيب */}
      <Modal
        visible={showSortModal}
        onClose={() => setShowSortModal(false)}
        title="ترتيب البطاقات"
        size="medium"
      >
        <SortOptionsMenu
          currentSort={filterOptions}
          onSortChange={(sortBy, sortOrder) => {
            setFilterOptions(prev => ({ ...prev, sortBy, sortOrder }));
            setShowSortModal(false);
          }}
        />
      </Modal>

      {/* شريط التحميل */}
      {(isCreating || isUpdating || isDeleting) && (
        <View style={styles.loadingOverlay}>
          <LoadingSpinner size="small" color={COLORS.primary} />
          <Text style={styles.loadingOverlayText}>
            {isCreating ? 'جاري الإنشاء...' :
             isUpdating ? 'جاري التحديث...' :
             'جاري الحذف...'}
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
};

// مكون نموذج إنشاء البطاقة
const CreateCardForm: React.FC<{
  onSubmit: (data: Partial<Card>) => void;
  onCancel: () => void;
  templates: CardTemplate[];
}> = ({ onSubmit, onCancel, templates }) => {
  const [formData, setFormData] = useState({
    name: '',
    company: '',
    position: '',
    description: '',
    templateId: templates[0]?.id || '',
  });

  const handleSubmit = () => {
    if (!formData.name.trim()) {
      Alert.alert('خطأ', 'اسم البطاقة مطلوب');
      return;
    }

    onSubmit(formData);
  };

  return (
    <View style={styles.createForm}>
      <CustomInput
        label="اسم البطاقة"
        placeholder="أدخل اسم البطاقة"
        value={formData.name}
        onChangeText={(text) => setFormData(prev => ({ ...prev, name: text }))}
        required
      />

      <CustomInput
        label="الشركة"
        placeholder="أدخل اسم الشركة"
        value={formData.company}
        onChangeText={(text) => setFormData(prev => ({ ...prev, company: text }))}
      />

      <CustomInput
        label="المنصب"
        placeholder="أدخل المنصب"
        value={formData.position}
        onChangeText={(text) => setFormData(prev => ({ ...prev, position: text }))}
      />

      <CustomInput
        label="الوصف"
        placeholder="وصف مختصر للبطاقة"
        value={formData.description}
        onChangeText={(text) => setFormData(prev => ({ ...prev, description: text }))}
        multiline
        numberOfLines={3}
      />

      <View style={styles.formActions}>
        <CustomButton
          title="إلغاء"
          onPress={onCancel}
          variant="outline"
          style={styles.formButton}
        />
        <CustomButton
          title="إنشاء البطاقة"
          onPress={handleSubmit}
          variant="primary"
          style={styles.formButton}
        />
      </View>
    </View>
  );
};

// مكون قائمة خيارات البطاقة
const CardOptionsMenu: React.FC<{
  card: Card;
  onEdit: () => void;
  onDuplicate: () => void;
  onToggleStatus: () => void;
  onDelete: () => void;
  onShare: () => void;
}> = ({ card, onEdit, onDuplicate, onToggleStatus, onDelete, onShare }) => {
  const options = [
    { icon: 'edit', title: 'تعديل', action: onEdit, color: COLORS.info },
    { icon: 'content-copy', title: 'نسخ', action: onDuplicate, color: COLORS.primary },
    {
      icon: card.isActive ? 'visibility-off' : 'visibility',
      title: card.isActive ? 'إلغاء التفعيل' : 'تفعيل',
      action: onToggleStatus,
      color: card.isActive ? COLORS.warning : COLORS.success
    },
    { icon: 'share', title: 'مشاركة', action: onShare, color: COLORS.accent },
    { icon: 'delete', title: 'حذف', action: onDelete, color: COLORS.error },
  ];

  return (
    <View style={styles.optionsMenu}>
      {options.map((option, index) => (
        <TouchableOpacity
          key={index}
          style={styles.optionItem}
          onPress={option.action}
        >
          <Icon name={option.icon} size={20} color={option.color} />
          <Text style={[styles.optionText, { color: option.color }]}>
            {option.title}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

// مكون خيارات الترتيب
const SortOptionsMenu: React.FC<{
  currentSort: FilterOptions;
  onSortChange: (sortBy: FilterOptions['sortBy'], sortOrder: FilterOptions['sortOrder']) => void;
}> = ({ currentSort, onSortChange }) => {
  const sortOptions = [
    { key: 'date', title: 'التاريخ' },
    { key: 'name', title: 'الاسم' },
    { key: 'views', title: 'المشاهدات' },
    { key: 'template', title: 'القالب' },
  ];

  return (
    <View style={styles.sortMenu}>
      <Text style={styles.sortMenuTitle}>ترتيب حسب:</Text>

      {sortOptions.map((option) => (
        <TouchableOpacity
          key={option.key}
          style={[
            styles.sortOption,
            currentSort.sortBy === option.key && styles.sortOptionActive
          ]}
          onPress={() => onSortChange(
            option.key as FilterOptions['sortBy'],
            currentSort.sortBy === option.key && currentSort.sortOrder === 'desc' ? 'asc' : 'desc'
          )}
        >
          <Text style={[
            styles.sortOptionText,
            currentSort.sortBy === option.key && styles.sortOptionTextActive
          ]}>
            {option.title}
          </Text>

          {currentSort.sortBy === option.key && (
            <Icon
              name={currentSort.sortOrder === 'asc' ? 'keyboard-arrow-up' : 'keyboard-arrow-down'}
              size={20}
              color={COLORS.primary}
            />
          )}
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // البحث والفلاتر
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  searchBar: {
    marginBottom: 12,
  },

  filtersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME_CONFIG.borderRadius.md,
    backgroundColor: COLORS.gray100,
  },

  filterButtonActive: {
    backgroundColor: COLORS.primary,
  },

  filterButtonText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginLeft: 6,
    fontFamily: 'Cairo-Medium',
  },

  filterButtonTextActive: {
    color: COLORS.white,
  },

  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },

  sortButtonText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginLeft: 6,
    fontFamily: 'Cairo-Medium',
  },

  viewModeButtons: {
    flexDirection: 'row',
    backgroundColor: COLORS.gray100,
    borderRadius: THEME_CONFIG.borderRadius.md,
    padding: 2,
  },

  viewModeButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME_CONFIG.borderRadius.sm,
  },

  viewModeButtonActive: {
    backgroundColor: COLORS.white,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },

  infoBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },

  cardsCount: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontFamily: 'Cairo-Regular',
  },

  activeFilter: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryAlpha10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: THEME_CONFIG.borderRadius.sm,
  },

  activeFilterText: {
    fontSize: 11,
    color: COLORS.primary,
    marginRight: 4,
    fontFamily: 'Cairo-Medium',
  },

  // شريط التحديد
  selectionToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: COLORS.primary,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.primaryDark,
  },

  selectionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  selectionCount: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
    marginRight: 16,
    fontFamily: 'Cairo-SemiBold',
  },

  selectAllText: {
    fontSize: 14,
    color: COLORS.whiteAlpha90,
    textDecorationLine: 'underline',
    fontFamily: 'Cairo-Medium',
  },

  selectionActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  selectionAction: {
    padding: 8,
    marginLeft: 8,
  },

  // البطاقات
  cardsContainer: {
    flex: 1,
  },

  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },

  loadingText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginTop: 16,
    fontFamily: 'Cairo-Regular',
  },

  cardsList: {
    padding: 16,
  },

  cardContainer: {
    marginBottom: 16,
  },

  cardGridContainer: {
    flex: 1,
    marginHorizontal: 4,
  },

  cardListContainer: {
    marginHorizontal: 0,
  },

  cardWrapper: {
    backgroundColor: COLORS.white,
    borderRadius: THEME_CONFIG.borderRadius.lg,
    shadowColor: COLORS.black,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    overflow: 'hidden',
    position: 'relative',
  },

  cardSelected: {
    borderWidth: 2,
    borderColor: COLORS.primary,
  },

  selectionOverlay: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 10,
  },

  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.whiteAlpha80,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.border,
  },

  checkboxSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },

  cardPreview: {
    padding: 16,
    minHeight: 120,
  },

  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },

  cardName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
    flex: 1,
    marginRight: 8,
    fontFamily: 'Cairo-SemiBold',
  },

  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },

  statusText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.white,
    fontFamily: 'Cairo-SemiBold',
  },

  cardCompany: {
    fontSize: 14,
    color: COLORS.whiteAlpha90,
    marginBottom: 12,
    fontFamily: 'Cairo-Regular',
  },

  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 'auto',
  },

  cardStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  cardViews: {
    fontSize: 12,
    color: COLORS.whiteAlpha80,
    marginLeft: 4,
    fontFamily: 'Cairo-Medium',
  },

  cardDate: {
    fontSize: 11,
    color: COLORS.whiteAlpha70,
    fontFamily: 'Cairo-Regular',
  },

  cardListInfo: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  cardDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 12,
    lineHeight: 20,
    fontFamily: 'Cairo-Regular',
  },

  cardListStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },

  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  statText: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginLeft: 4,
    fontFamily: 'Cairo-Regular',
  },

  quickActions: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
  },

  quickActionButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.whiteAlpha90,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },

  // زر الإضافة العائم
  fabContainer: {
    position: 'absolute',
    bottom: 24,
    right: 24,
  },

  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },

  // النوافذ المنبثقة
  createForm: {
    padding: 20,
  },

  formActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
  },

  formButton: {
    flex: 1,
    marginHorizontal: 8,
  },

  optionsMenu: {
    padding: 16,
  },

  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  optionText: {
    fontSize: 16,
    marginLeft: 12,
    fontFamily: 'Cairo-Regular',
  },

  sortMenu: {
    padding: 16,
  },

  sortMenuTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 16,
    fontFamily: 'Cairo-SemiBold',
  },

  sortOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: THEME_CONFIG.borderRadius.md,
    marginBottom: 8,
  },

  sortOptionActive: {
    backgroundColor: COLORS.primaryAlpha10,
  },

  sortOptionText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    fontFamily: 'Cairo-Regular',
  },

  sortOptionTextActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },

  // التحميل
  loadingOverlay: {
    position: 'absolute',
    bottom: 80,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: THEME_CONFIG.borderRadius.md,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },

  loadingOverlayText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginLeft: 8,
    fontFamily: 'Cairo-Regular',
  },
});

export default CardsScreen;
