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
  Alert,
  Vibration,
  PermissionsAndroid,
  Platform,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { Camera, useCameraDevices } from 'react-native-vision-camera';
import { useScanBarcodes, BarcodeFormat } from 'vision-camera-code-scanner';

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
import { useQR, useAuth, useUI, useSync } from '../../store';
import { COLORS, THEME_CONFIG } from '../../utils/theme/colors';
import { QRCodeData, QRType, QRScanHistory } from '../../types';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface TabConfig {
  id: string;
  title: string;
  icon: string;
  component: React.ComponentType<any>;
}

const QRScreen: React.FC = () => {
  const navigation = useNavigation();
  const { user } = useAuth();
  const {
    qrCodes,
    scanHistory,
    selectedQR,
    isGenerating,
    isScanning,
    isScannerActive,
    flashEnabled,
    cameraPermission,
    generateQR,
    scanQRCode,
    startScanner,
    stopScanner,
    toggleFlash,
    requestCameraPermission,
    setSelectedQR,
    loadUserQRCodes,
    deleteQRCode,
  } = useQR();
  const { addNotification } = useUI();
  const { syncAllData } = useSync();

  // حالات المكون
  const [activeTab, setActiveTab] = useState<'scanner' | 'generate' | 'history' | 'my-codes'>('scanner');
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showQRPreview, setShowQRPreview] = useState(false);
  const [showQROptions, setShowQROptions] = useState(false);
  const [generatedQRUrl, setGeneratedQRUrl] = useState<string>('');
  const [scanFrameAnimation] = useState(new Animated.Value(0));

  // بيانات توليد QR
  const [qrGenerationData, setQrGenerationData] = useState({
    type: 'text' as QRType,
    content: '',
    title: '',
    customization: {
      size: 300,
      backgroundColor: COLORS.white,
      foregroundColor: COLORS.black,
      margin: 20,
      errorCorrectionLevel: 'M' as const,
    },
  });

  // المراجع للأنيميشن
  const tabAnimation = useRef(new Animated.Value(0)).current;
  const scannerAnimation = useRef(new Animated.Value(0)).current;
  const contentAnimation = useRef(new Animated.Value(0)).current;

  // إعداد الكاميرا
  const devices = useCameraDevices();
  const device = devices.back;

  const [frameProcessor, barcodes] = useScanBarcodes([
    BarcodeFormat.QR_CODE,
    BarcodeFormat.EAN_13,
    BarcodeFormat.CODE_128,
  ], {
    checkInverted: true,
  });

  // تكوين التبويبات
  const tabs: TabConfig[] = [
    {
      id: 'scanner',
      title: 'المسح',
      icon: 'qr-code-scanner',
      component: ScannerTab,
    },
    {
      id: 'generate',
      title: 'إنشاء',
      icon: 'qr-code',
      component: GenerateTab,
    },
    {
      id: 'history',
      title: 'السجل',
      icon: 'history',
      component: HistoryTab,
    },
    {
      id: 'my-codes',
      title: 'أكوادي',
      icon: 'folder',
      component: MyCodesTab,
    },
  ];

  // تأثيرات التحميل
  useEffect(() => {
    startIntroAnimations();
    loadInitialData();
    requestCameraPermissions();
  }, []);

  // مراقبة التبويب النشط
  useEffect(() => {
    Animated.timing(tabAnimation, {
      toValue: tabs.findIndex(tab => tab.id === activeTab),
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [activeTab]);

  // مراقبة نتائج المسح
  useEffect(() => {
    if (barcodes.length > 0 && isScannerActive) {
      handleBarcodeDetected(barcodes[0]);
    }
  }, [barcodes, isScannerActive]);

  // تركيز على الشاشة
  useFocusEffect(
    useCallback(() => {
      if (activeTab === 'scanner') {
        startScanner();
      }
      return () => {
        stopScanner();
      };
    }, [activeTab])
  );

  // تشغيل الأنيميشن الأولي
  const startIntroAnimations = () => {
    Animated.sequence([
      Animated.timing(contentAnimation, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(scannerAnimation, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();

    // تشغيل أنيميشن إطار المسح
    startScanFrameAnimation();
  };

  // أنيميشن إطار المسح
  const startScanFrameAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(scanFrameAnimation, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(scanFrameAnimation, {
          toValue: 0,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  // تحميل البيانات الأولية
  const loadInitialData = async () => {
    try {
      await loadUserQRCodes();
    } catch (error) {
      console.error('Failed to load QR data:', error);
    }
  };

  // طلب صلاحيات الكاميرا
  const requestCameraPermissions = async () => {
    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'صلاحية الكاميرا',
            message: 'يحتاج التطبيق لصلاحية الكاميرا لمسح رموز QR',
            buttonNeutral: 'اسأل لاحقاً',
            buttonNegative: 'إلغاء',
            buttonPositive: 'موافق',
          }
        );

        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          Alert.alert('خطأ', 'لا يمكن استخدام المسح بدون صلاحية الكاميرا');
          return;
        }
      }

      await requestCameraPermission();
    } catch (error) {
      console.error('Camera permission error:', error);
    }
  };

  // معالجة اكتشاف الباركود
  const handleBarcodeDetected = async (barcode: any) => {
    try {
      if (!barcode.rawValue) return;

      // إيقاف المسح مؤقتاً
      stopScanner();

      // تشغيل الاهتزاز
      Vibration.vibrate(100);

      // معالجة البيانات الممسوحة
      const scannedData = await scanQRCode(barcode.rawValue);

      if (scannedData) {
        addNotification({
          type: 'success',
          title: 'تم المسح بنجاح',
          message: 'تم مسح الرمز وحفظه في السجل',
        });

        // عرض النتيجة
        setSelectedQR(scannedData as any);
        setShowQRPreview(true);
      }

    } catch (error) {
      console.error('Barcode detection error:', error);
      addNotification({
        type: 'error',
        title: 'خطأ في المسح',
        message: 'فشل في قراءة الرمز',
      });
    } finally {
      // إعادة تشغيل المسح بعد تأخير
      setTimeout(() => {
        if (activeTab === 'scanner') {
          startScanner();
        }
      }, 2000);
    }
  };

  // معالجة التحديث
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        syncAllData(),
        loadUserQRCodes(),
      ]);

      addNotification({
        type: 'success',
        title: 'تم التحديث',
        message: 'تم تحديث بيانات QR بنجاح',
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

  // توليد QR جديد
  const handleGenerateQR = async () => {
    try {
      if (!qrGenerationData.content.trim()) {
        Alert.alert('خطأ', 'يرجى إدخال المحتوى المطلوب');
        return;
      }

      const qrUrl = await generateQR(
        qrGenerationData.type,
        qrGenerationData.content,
        {
          size: qrGenerationData.customization.size,
          format: 'png',
          quality: 'high',
          transparent: false,
          margin: qrGenerationData.customization.margin,
          embedLogo: false,
          logoSize: 20,
        }
      );

      if (qrUrl) {
        setGeneratedQRUrl(qrUrl);
        setShowQRPreview(true);

        addNotification({
          type: 'success',
          title: 'تم الإنشاء',
          message: 'تم إنشاء رمز QR بنجاح',
        });
      }
    } catch (error) {
      console.error('QR generation error:', error);
    }
  };

  // عرض التبويبات
  const renderTabs = () => (
    <View style={styles.tabsContainer}>
      <View style={styles.tabsBackground}>
        <Animated.View
          style={[
            styles.tabIndicator,
            {
              left: tabAnimation.interpolate({
                inputRange: [0, 1, 2, 3],
                outputRange: ['2%', '27%', '52%', '77%'],
              }),
            },
          ]}
        />

        {tabs.map((tab, index) => (
          <TouchableOpacity
            key={tab.id}
            style={styles.tab}
            onPress={() => setActiveTab(tab.id as any)}
            activeOpacity={0.7}
          >
            <Icon
              name={tab.icon}
              size={20}
              color={activeTab === tab.id ? COLORS.primary : COLORS.textMuted}
            />
            <Text
              style={[
                styles.tabText,
                { color: activeTab === tab.id ? COLORS.primary : COLORS.textMuted }
              ]}
            >
              {tab.title}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  // عرض المحتوى الرئيسي
  const renderContent = () => {
    const activeTabConfig = tabs.find(tab => tab.id === activeTab);
    if (!activeTabConfig) return null;

    const TabComponent = activeTabConfig.component;

    return (
      <Animated.View
        style={[
          styles.contentContainer,
          {
            opacity: contentAnimation,
            transform: [{
              translateY: contentAnimation.interpolate({
                inputRange: [0, 1],
                outputRange: [20, 0],
              }),
            }],
          },
        ]}
      >
        <TabComponent
          // تمرير البيانات والوظائف المطلوبة
          qrCodes={qrCodes}
          scanHistory={scanHistory}
          isScanning={isScanning}
          isGenerating={isGenerating}
          device={device}
          frameProcessor={frameProcessor}
          flashEnabled={flashEnabled}
          onToggleFlash={toggleFlash}
          onGenerate={handleGenerateQR}
          generationData={qrGenerationData}
          setGenerationData={setQrGenerationData}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
        />
      </Animated.View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header
        title="QR كود"
        showBack={false}
        rightAction={{
          icon: 'settings',
          onPress: () => navigation.navigate('QRSettings' as never),
        }}
      />

      {renderTabs()}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {renderContent()}
      </ScrollView>

      {/* نافذة معاينة QR */}
      <Modal
        visible={showQRPreview}
        onClose={() => setShowQRPreview(false)}
        title="معاينة QR"
        size="large"
        scrollable
      >
        <QRPreviewModal
          qrData={selectedQR}
          generatedUrl={generatedQRUrl}
          onClose={() => setShowQRPreview(false)}
          onSave={() => {
            setShowQRPreview(false);
            addNotification({
              type: 'success',
              title: 'تم الحفظ',
              message: 'تم حفظ رمز QR بنجاح',
            });
          }}
        />
      </Modal>

      {/* نافذة خيارات QR */}
      <Modal
        visible={showQROptions}
        onClose={() => setShowQROptions(false)}
        title="خيارات الرمز"
        size="medium"
      >
        {selectedQR && (
          <QROptionsModal
            qrData={selectedQR}
            onEdit={() => {
              setShowQROptions(false);
              // فتح محرر QR
            }}
            onDelete={() => {
              setShowQROptions(false);
              handleDeleteQR(selectedQR.id);
            }}
            onShare={() => {
              setShowQROptions(false);
              // مشاركة QR
            }}
          />
        )}
      </Modal>
    </SafeAreaView>
  );

  // دالة حذف QR
  function handleDeleteQR(qrId: string) {
    Alert.alert(
      'حذف الرمز',
      'هل تريد حذف هذا الرمز؟',
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'حذف',
          style: 'destructive',
          onPress: async () => {
            const success = await deleteQRCode(qrId);
            if (success) {
              addNotification({
                type: 'success',
                title: 'تم الحذف',
                message: 'تم حذف الرمز بنجاح',
              });
            }
          },
        },
      ]
    );
  }
};

// مكون تبويب المسح
const ScannerTab: React.FC<{
  device: any;
  frameProcessor: any;
  flashEnabled: boolean;
  onToggleFlash: () => void;
  isScanning: boolean;
}> = ({ device, frameProcessor, flashEnabled, onToggleFlash, isScanning }) => {
  if (!device) {
    return (
      <View style={styles.scannerContainer}>
        <EmptyState
          icon="camera-alt"
          title="الكاميرا غير متاحة"
          description="تأكد من منح الصلاحيات اللازمة"
        />
      </View>
    );
  }

  return (
    <View style={styles.scannerContainer}>
      <View style={styles.cameraContainer}>
        <Camera
          style={styles.camera}
          device={device}
          isActive={isScanning}
          frameProcessor={frameProcessor}
          frameProcessorFps={5}
        />

        {/* إطار المسح */}
        <View style={styles.scanFrame}>
          <View style={styles.scanCorners}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
          </View>

          {/* خط المسح المتحرك */}
          <Animated.View
            style={[
              styles.scanLine,
              {
                opacity: isScanning ? 1 : 0,
              },
            ]}
          />
        </View>

        {/* أزرار التحكم */}
        <View style={styles.cameraControls}>
          <TouchableOpacity
            style={[styles.controlButton, flashEnabled && styles.controlButtonActive]}
            onPress={onToggleFlash}
          >
            <Icon
              name={flashEnabled ? "flash-on" : "flash-off"}
              size={24}
              color={flashEnabled ? COLORS.primary : COLORS.white}
            />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.scannerInfo}>
        <Text style={styles.scannerTitle}>وجه الكاميرا نحو رمز QR</Text>
        <Text style={styles.scannerDescription}>
          سيتم مسح الرمز تلقائياً عند اكتشافه
        </Text>
      </View>
    </View>
  );
};

// مكون تبويب الإنشاء
const GenerateTab: React.FC<{
  onGenerate: () => void;
  generationData: any;
  setGenerationData: (data: any) => void;
  isGenerating: boolean;
}> = ({ onGenerate, generationData, setGenerationData, isGenerating }) => {
  const qrTypes = [
    { id: 'text', title: 'نص', icon: 'text-fields' },
    { id: 'url', title: 'رابط', icon: 'link' },
    { id: 'email', title: 'بريد إلكتروني', icon: 'email' },
    { id: 'phone', title: 'هاتف', icon: 'phone' },
    { id: 'sms', title: 'رسالة نصية', icon: 'sms' },
    { id: 'wifi', title: 'واي فاي', icon: 'wifi' },
    { id: 'vcard', title: 'بطاقة اتصال', icon: 'contact-page' },
    { id: 'location', title: 'موقع', icon: 'location-on' },
  ];

  return (
    <View style={styles.generateContainer}>
      <Text style={styles.sectionTitle}>إنشاء رمز QR جديد</Text>

      {/* اختيار نوع QR */}
      <View style={styles.typeSelector}>
        <Text style={styles.sectionSubtitle}>نوع المحتوى:</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.typesScroll}
        >
          {qrTypes.map((type) => (
            <TouchableOpacity
              key={type.id}
              style={[
                styles.typeCard,
                generationData.type === type.id && styles.typeCardActive
              ]}
              onPress={() => setGenerationData({
                ...generationData,
                type: type.id,
                content: ''
              })}
            >
              <Icon
                name={type.icon}
                size={24}
                color={generationData.type === type.id ? COLORS.primary : COLORS.textMuted}
              />
              <Text
                style={[
                  styles.typeText,
                  { color: generationData.type === type.id ? COLORS.primary : COLORS.textMuted }
                ]}
              >
                {type.title}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* حقل المحتوى */}
      <View style={styles.contentInput}>
        <CustomInput
          label="المحتوى"
          placeholder={getPlaceholderForType(generationData.type)}
          value={generationData.content}
          onChangeText={(text) => setGenerationData({
            ...generationData,
            content: text
          })}
          multiline={generationData.type === 'text'}
          numberOfLines={generationData.type === 'text' ? 4 : 1}
          keyboardType={getKeyboardTypeForType(generationData.type)}
        />
      </View>

      {/* إعدادات التخصيص */}
      <View style={styles.customizationSection}>
        <Text style={styles.sectionSubtitle}>إعدادات التصميم:</Text>

        <View style={styles.customizationRow}>
          <Text style={styles.customizationLabel}>الحجم:</Text>
          <View style={styles.sizeSelector}>
            {[200, 300, 400, 500].map((size) => (
              <TouchableOpacity
                key={size}
                style={[
                  styles.sizeOption,
                  generationData.customization.size === size && styles.sizeOptionActive
                ]}
                onPress={() => setGenerationData({
                  ...generationData,
                  customization: {
                    ...generationData.customization,
                    size
                  }
                })}
              >
                <Text
                  style={[
                    styles.sizeText,
                    { color: generationData.customization.size === size ? COLORS.white : COLORS.textMuted }
                  ]}
                >
                  {size}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {/* زر الإنشاء */}
      <CustomButton
        title={isGenerating ? "جاري الإنشاء..." : "إنشاء رمز QR"}
        onPress={onGenerate}
        loading={isGenerating}
        disabled={isGenerating || !generationData.content.trim()}
        variant="primary"
        size="large"
        fullWidth
        style={styles.generateButton}
        icon="qr-code"
      />

      {/* نصائح */}
      <View style={styles.tipsSection}>
        <Text style={styles.tipsTitle}>💡 نصائح:</Text>
        <Text style={styles.tipText}>• استخدم نصوص قصيرة للحصول على أفضل جودة</Text>
        <Text style={styles.tipText}>• تأكد من صحة الروابط والبيانات</Text>
        <Text style={styles.tipText}>• اختبر الرمز قبل الطباعة أو المشاركة</Text>
      </View>
    </View>
  );
};

// مكون تبويب السجل
const HistoryTab: React.FC<{
  scanHistory: QRScanHistory[];
  searchQuery: string;
  setSearchQuery: (query: string) => void;
}> = ({ scanHistory, searchQuery, setSearchQuery }) => {
  const filteredHistory = scanHistory.filter(item =>
    item.data.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <View style={styles.historyContainer}>
      <SearchBar
        placeholder="البحث في السجل..."
        value={searchQuery}
        onSearch={setSearchQuery}
        style={styles.historySearch}
      />

      {filteredHistory.length === 0 ? (
        <EmptyState
          icon="history"
          title="لا يوجد سجل"
          description={
            searchQuery
              ? "لم نجد نتائج تطابق البحث"
              : "ستظهر الرموز الممسوحة هنا"
          }
        />
      ) : (
        <View style={styles.historyList}>
          {filteredHistory.map((item, index) => (
            <TouchableOpacity
              key={item.id}
              style={styles.historyItem}
              onPress={() => {
                // عرض تفاصيل العنصر
              }}
            >
              <View style={styles.historyIcon}>
                <Icon
                  name={getIconForQRType(item.type)}
                  size={20}
                  color={COLORS.primary}
                />
              </View>

              <View style={styles.historyContent}>
                <Text style={styles.historyTitle} numberOfLines={1}>
                  {item.data}
                </Text>
                <Text style={styles.historySubtitle}>
                  {getTypeDisplayName(item.type)} • {formatDate(item.scannedAt)}
                </Text>
              </View>

              <Icon name="chevron-right" size={20} color={COLORS.textMuted} />
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
};

// مكون تبويب الأكواد الخاصة
const MyCodesTab: React.FC<{
  qrCodes: QRCodeData[];
  searchQuery: string;
  setSearchQuery: (query: string) => void;
}> = ({ qrCodes, searchQuery, setSearchQuery }) => {
  const filteredCodes = qrCodes.filter(code =>
    code.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    code.data.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <View style={styles.myCodesContainer}>
      <SearchBar
        placeholder="البحث في أكوادي..."
        value={searchQuery}
        onSearch={setSearchQuery}
        style={styles.myCodesSearch}
      />

      {filteredCodes.length === 0 ? (
        <EmptyState
          icon="qr-code"
          title="لا توجد أكواد"
          description={
            searchQuery
              ? "لم نجد أكواد تطابق البحث"
              : "أنشئ أول رمز QR لك"
          }
          actionButton={{
            title: "إنشاء رمز جديد",
            onPress: () => {/* الانتقال لتبويب الإنشاء */},
          }}
        />
      ) : (
        <View style={styles.codesList}>
          {filteredCodes.map((code, index) => (
            <TouchableOpacity
              key={code.id}
              style={styles.codeItem}
              onPress={() => {
                // عرض تفاصيل الكود
              }}
            >
              <View style={styles.codePreview}>
                {/* معاينة مصغرة للـ QR */}
                <View style={styles.qrPreviewPlaceholder}>
                  <Icon name="qr-code" size={24} color={COLORS.textMuted} />
                </View>
              </View>

              <View style={styles.codeInfo}>
                <Text style={styles.codeName} numberOfLines={1}>
                  {code.name || 'رمز QR'}
                </Text>
                <Text style={styles.codeData} numberOfLines={2}>
                  {code.data}
                </Text>
                <View style={styles.codeStats}>
                  <View style={styles.codeStat}>
                    <Icon name="visibility" size={14} color={COLORS.textMuted} />
                    <Text style={styles.codeStatText}>
                      {code.analytics?.totalScans || 0}
                    </Text>
                  </View>
                  <Text style={styles.codeDate}>
                    {formatDate(code.createdAt)}
                  </Text>
                </View>
              </View>

              <TouchableOpacity style={styles.codeOptions}>
                <Icon name="more-vert" size={20} color={COLORS.textMuted} />
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
};

// مكون معاينة QR
const QRPreviewModal: React.FC<{
  qrData: any;
  generatedUrl: string;
  onClose: () => void;
  onSave: () => void;
}> = ({ qrData, generatedUrl, onClose, onSave }) => {
  return (
    <View style={styles.previewModal}>
      <View style={styles.qrImageContainer}>
        {generatedUrl ? (
          <Image source={{ uri: generatedUrl }} style={styles.qrImage} />
        ) : (
          <View style={styles.qrImagePlaceholder}>
            <Icon name="qr-code" size={80} color={COLORS.textMuted} />
          </View>
        )}
      </View>

      <View style={styles.qrDetails}>
        <Text style={styles.qrDetailsTitle}>تفاصيل الرمز:</Text>
        <Text style={styles.qrDetailsText}>
          النوع: {getTypeDisplayName(qrData?.type || 'text')}
        </Text>
        <Text style={styles.qrDetailsText}>
          المحتوى: {qrData?.data || 'غير محدد'}
        </Text>
        <Text style={styles.qrDetailsText}>
          التاريخ: {formatDate(new Date().toISOString())}
        </Text>
      </View>

      <View style={styles.previewActions}>
        <CustomButton
          title="حفظ"
          onPress={onSave}
          variant="primary"
          style={styles.previewButton}
          icon="save"
        />
        <CustomButton
          title="مشاركة"
          onPress={() => {
            // مشاركة الرمز
          }}
          variant="outline"
          style={styles.previewButton}
          icon="share"
        />
      </View>
    </View>
  );
};

// مكون خيارات QR
const QROptionsModal: React.FC<{
  qrData: any;
  onEdit: () => void;
  onDelete: () => void;
  onShare: () => void;
}> = ({ qrData, onEdit, onDelete, onShare }) => {
  const options = [
    { icon: 'edit', title: 'تعديل', action: onEdit, color: COLORS.info },
    { icon: 'share', title: 'مشاركة', action: onShare, color: COLORS.primary },
    { icon: 'download', title: 'تحميل', action: () => {}, color: COLORS.success },
    { icon: 'delete', title: 'حذف', action: onDelete, color: COLORS.error },
  ];

  return (
    <View style={styles.optionsModal}>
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

// دوال مساعدة
const getPlaceholderForType = (type: QRType): string => {
  const placeholders: Record<QRType, string> = {
    text: 'أدخل النص المطلوب...',
    url: 'https://example.com',
    email: 'example@email.com',
    phone: '+966501234567',
    sms: 'رقم الهاتف',
    wifi: 'اسم الشبكة',
    vcard: 'معلومات الاتصال',
    location: 'الإحداثيات',
    card: 'معرف البطاقة',
    event: 'تفاصيل الحدث',
  };
  return placeholders[type] || 'أدخل المحتوى...';
};

const getKeyboardTypeForType = (type: QRType) => {
  switch (type) {
    case 'email':
      return 'email-address';
    case 'phone':
    case 'sms':
      return 'phone-pad';
    case 'url':
      return 'url';
    default:
      return 'default';
  }
};

const getIconForQRType = (type: QRType): string => {
  const icons: Record<QRType, string> = {
    text: 'text-fields',
    url: 'link',
    email: 'email',
    phone: 'phone',
    sms: 'sms',
    wifi: 'wifi',
    vcard: 'contact-page',
    location: 'location-on',
    card: 'credit-card',
    event: 'event',
  };
  return icons[type] || 'qr-code';
};

const getTypeDisplayName = (type: QRType): string => {
  const names: Record<QRType, string> = {
    text: 'نص',
    url: 'رابط',
    email: 'بريد إلكتروني',
    phone: 'هاتف',
    sms: 'رسالة نصية',
    wifi: 'واي فاي',
    vcard: 'بطاقة اتصال',
    location: 'موقع',
    card: 'بطاقة',
    event: 'حدث',
  };
  return names[type] || 'غير محدد';
};

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

  if (diffInHours < 1) {
    return 'منذ قليل';
  } else if (diffInHours < 24) {
    return `منذ ${Math.floor(diffInHours)} ساعة`;
  } else if (diffInHours < 48) {
    return 'أمس';
  } else {
    return date.toLocaleDateString('ar-SA');
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // التبويبات
  tabsContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  tabsBackground: {
    flexDirection: 'row',
    backgroundColor: COLORS.gray100,
    borderRadius: THEME_CONFIG.borderRadius.lg,
    padding: 4,
    position: 'relative',
  },

  tabIndicator: {
    position: 'absolute',
    top: 4,
    width: '23%',
    height: '100%',
    backgroundColor: COLORS.white,
    borderRadius: THEME_CONFIG.borderRadius.md,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },

  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },

  tabText: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 4,
    fontFamily: 'Cairo-Medium',
  },

  // المحتوى
  scrollView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
  },

  contentContainer: {
    flex: 1,
    padding: 20,
  },

  // المسح
  scannerContainer: {
    flex: 1,
  },

  cameraContainer: {
    height: 300,
    borderRadius: THEME_CONFIG.borderRadius.lg,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: COLORS.black,
  },

  camera: {
    flex: 1,
  },

  scanFrame: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 200,
    height: 200,
    marginTop: -100,
    marginLeft: -100,
  },

  scanCorners: {
    flex: 1,
    position: 'relative',
  },

  corner: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderColor: COLORS.primary,
    borderWidth: 3,
  },

  topLeft: {
    top: 0,
    left: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },

  topRight: {
    top: 0,
    right: 0,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
  },

  bottomLeft: {
    bottom: 0,
    left: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
  },

  bottomRight: {
    bottom: 0,
    right: 0,
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },

  scanLine: {
    position: 'absolute',
    top: '50%',
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: COLORS.primary,
    opacity: 0.8,
  },

  cameraControls: {
    position: 'absolute',
    bottom: 20,
    right: 20,
  },

  controlButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.blackAlpha50,
    alignItems: 'center',
    justifyContent: 'center',
  },

  controlButtonActive: {
    backgroundColor: COLORS.white,
  },

  scannerInfo: {
    alignItems: 'center',
    marginTop: 24,
    paddingHorizontal: 20,
  },

  scannerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 8,
    fontFamily: 'Cairo-SemiBold',
  },

  scannerDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    fontFamily: 'Cairo-Regular',
  },

  // الإنشاء
  generateContainer: {
    flex: 1,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 20,
    fontFamily: 'Cairo-Bold',
  },

  sectionSubtitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 12,
    fontFamily: 'Cairo-SemiBold',
  },

  typeSelector: {
    marginBottom: 24,
  },

  typesScroll: {
    paddingVertical: 8,
  },

  typeCard: {
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 12,
    marginRight: 12,
    borderRadius: THEME_CONFIG.borderRadius.md,
    backgroundColor: COLORS.gray50,
    minWidth: 80,
  },

  typeCardActive: {
    backgroundColor: COLORS.primaryAlpha10,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },

  typeText: {
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
    fontFamily: 'Cairo-Medium',
  },

  contentInput: {
    marginBottom: 24,
  },

  customizationSection: {
    marginBottom: 24,
  },

  customizationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },

  customizationLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontFamily: 'Cairo-Regular',
  },

  sizeSelector: {
    flexDirection: 'row',
  },

  sizeOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginLeft: 8,
    borderRadius: THEME_CONFIG.borderRadius.sm,
    backgroundColor: COLORS.gray100,
  },

  sizeOptionActive: {
    backgroundColor: COLORS.primary,
  },

  sizeText: {
    fontSize: 12,
    fontWeight: '500',
    fontFamily: 'Cairo-Medium',
  },

  generateButton: {
    marginBottom: 24,
  },

  tipsSection: {
    backgroundColor: COLORS.infoAlpha10,
    padding: 16,
    borderRadius: THEME_CONFIG.borderRadius.md,
  },

  tipsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.info,
    marginBottom: 8,
    fontFamily: 'Cairo-SemiBold',
  },

  tipText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 4,
    fontFamily: 'Cairo-Regular',
  },

  // السجل
  historyContainer: {
    flex: 1,
  },

  historySearch: {
    marginBottom: 20,
  },

  historyList: {},

  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: 16,
    marginBottom: 8,
    borderRadius: THEME_CONFIG.borderRadius.md,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },

  historyIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primaryAlpha10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  historyContent: {
    flex: 1,
  },

  historyTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
    fontFamily: 'Cairo-SemiBold',
  },

  historySubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontFamily: 'Cairo-Regular',
  },

  // الأكواد الخاصة
  myCodesContainer: {
    flex: 1,
  },

  myCodesSearch: {
    marginBottom: 20,
  },

  codesList: {},

  codeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: 16,
    marginBottom: 12,
    borderRadius: THEME_CONFIG.borderRadius.lg,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },

  codePreview: {
    marginRight: 12,
  },

  qrPreviewPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: COLORS.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },

  codeInfo: {
    flex: 1,
  },

  codeName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
    fontFamily: 'Cairo-SemiBold',
  },

  codeData: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 8,
    fontFamily: 'Cairo-Regular',
  },

  codeStats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  codeStat: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  codeStatText: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginLeft: 4,
    fontFamily: 'Cairo-Regular',
  },

  codeDate: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontFamily: 'Cairo-Regular',
  },

  codeOptions: {
    padding: 8,
  },

  // المعاينة
  previewModal: {
    padding: 20,
    alignItems: 'center',
  },

  qrImageContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },

  qrImage: {
    width: 200,
    height: 200,
    borderRadius: 8,
  },

  qrImagePlaceholder: {
    width: 200,
    height: 200,
    borderRadius: 8,
    backgroundColor: COLORS.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },

  qrDetails: {
    width: '100%',
    backgroundColor: COLORS.gray50,
    padding: 16,
    borderRadius: THEME_CONFIG.borderRadius.md,
    marginBottom: 24,
  },

  qrDetailsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 8,
    fontFamily: 'Cairo-SemiBold',
  },

  qrDetailsText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 4,
    fontFamily: 'Cairo-Regular',
  },

  previewActions: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
  },

  previewButton: {
    flex: 1,
    marginHorizontal: 8,
  },

  // الخيارات
  optionsModal: {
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
});

export default QRScreen;
