import { StateCreator } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  QRCodeData,
  QRType,
  QRCustomization,
  QRAnalytics,
  QRPattern,
  QRCornerStyle,
  QRDotStyle,
  ApiResponse,
  PaginatedResponse,
  LocationData,
  DeviceType,
} from '../../types';

// Storage Keys
const STORAGE_KEYS = {
  QR_CODES: 'user_qr_codes',
  QR_HISTORY: 'qr_scan_history',
  QR_SETTINGS: 'qr_settings',
  QR_TEMPLATES: 'qr_templates',
  QR_ANALYTICS: 'qr_analytics',
  GENERATED_QRS: 'generated_qrs',
} as const;

// QR Scan History Interface
interface QRScanHistory {
  id: string;
  qrId?: string;
  type: QRType;
  data: string;
  rawData: string;
  scannedAt: string;
  location?: LocationData;
  deviceType: DeviceType;
  isOwn: boolean;
  cardId?: string;
  contactId?: string;
  metadata?: Record<string, any>;
}

// QR Template Interface
interface QRTemplate {
  id: string;
  name: string;
  category: 'business' | 'personal' | 'event' | 'product' | 'custom';
  customization: QRCustomization;
  isDefault: boolean;
  isPremium: boolean;
  preview: string;
  createdAt: string;
}

// QR Settings Interface
interface QRSettings {
  defaultCustomization: QRCustomization;
  autoSave: boolean;
  enableAnalytics: boolean;
  enableLocation: boolean;
  saveToGallery: boolean;
  defaultFormat: 'png' | 'svg' | 'pdf';
  defaultSize: number;
  enableVibration: boolean;
  enableSound: boolean;
  autoFocus: boolean;
  flashlight: boolean;
  scanTimeout: number;
  historyLimit: number;
  cloudSync: boolean;
}

// QR Generation Options
interface QRGenerationOptions {
  size: number;
  format: 'png' | 'svg' | 'pdf';
  quality: 'low' | 'medium' | 'high' | 'ultra';
  transparent: boolean;
  margin: number;
  embedLogo: boolean;
  logoUrl?: string;
  logoSize: number;
  batch?: {
    count: number;
    data: string[];
    namePattern: string;
  };
}

// QR State Interface
export interface QRState {
  // QR Codes Data
  qrCodes: QRCodeData[];
  selectedQR: QRCodeData | null;
  generatedQR: QRCodeData | null;

  // Templates
  templates: QRTemplate[];
  selectedTemplate: QRTemplate | null;
  customTemplates: QRTemplate[];

  // Scanning
  scanHistory: QRScanHistory[];
  lastScanned: QRScanHistory | null;
  isScannerActive: boolean;
  scanResults: QRScanHistory[];

  // Generation
  isGenerating: boolean;
  isCustomizing: boolean;
  generationProgress: number;
  batchProgress: number;

  // Loading States
  isLoading: boolean;
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
  isScanning: boolean;
  isAnalyzing: boolean;
  isExporting: boolean;

  // Analytics
  analytics: Record<string, QRAnalytics>;
  globalAnalytics: {
    totalGenerated: number;
    totalScans: number;
    uniqueScans: number;
    topPerforming: string | null;
    scansByType: Record<QRType, number>;
    scansByLocation: { country: string; count: number }[];
    scansByDevice: { device: DeviceType; count: number }[];
    recentActivity: QRScanHistory[];
  };

  // Search & Filter
  searchQuery: string;
  filterType: QRType[];
  filterActive: boolean | null;
  sortBy: 'date' | 'scans' | 'name' | 'type';
  sortOrder: 'asc' | 'desc';

  // Camera & Scanner
  cameraPermission: 'granted' | 'denied' | 'undetermined';
  flashEnabled: boolean;
  autoFocusEnabled: boolean;
  scanBounds: {
    x: number;
    y: number;
    width: number;
    height: number;
  } | null;

  // Settings
  settings: QRSettings;

  // Export & Share
  exportProgress: number;
  shareUrl: string | null;

  // Error Handling
  error: string | null;
  createError: string | null;
  updateError: string | null;
  deleteError: string | null;
  scanError: string | null;
  generationError: string | null;

  // UI State
  activeTab: 'generate' | 'scan' | 'history' | 'analytics';
  showPreview: boolean;
  showCustomization: boolean;
  showBatchGeneration: boolean;
  selectedHistory: QRScanHistory[];

  // Pagination
  currentPage: number;
  totalPages: number;
  hasMore: boolean;
}

// QR Actions Interface
export interface QRActions {
  // QR Code Management
  createQRCode: (type: QRType, data: string, customization?: Partial<QRCustomization>) => Promise<QRCodeData | null>;
  updateQRCode: (qrId: string, updates: Partial<QRCodeData>) => Promise<boolean>;
  deleteQRCode: (qrId: string) => Promise<boolean>;
  duplicateQRCode: (qrId: string) => Promise<QRCodeData | null>;

  // Bulk Operations
  bulkDeleteQRCodes: (qrIds: string[]) => Promise<boolean>;
  bulkUpdateQRCodes: (qrIds: string[], updates: Partial<QRCodeData>) => Promise<boolean>;
  bulkActivateQRCodes: (qrIds: string[]) => Promise<boolean>;
  bulkDeactivateQRCodes: (qrIds: string[]) => Promise<boolean>;
  bulkExportQRCodes: (qrIds: string[], options: QRGenerationOptions) => Promise<string | null>;

  // Generation
  generateQR: (type: QRType, data: string, options?: QRGenerationOptions) => Promise<string | null>;
  generateBatchQR: (type: QRType, dataList: string[], options: QRGenerationOptions) => Promise<string[] | null>;
  regenerateQR: (qrId: string, options?: QRGenerationOptions) => Promise<string | null>;
  previewQR: (type: QRType, data: string, customization: QRCustomization) => Promise<string | null>;

  // Scanning
  startScanner: () => Promise<boolean>;
  stopScanner: () => void;
  scanQRCode: (imageUri: string) => Promise<QRScanHistory | null>;
  processScannedData: (data: string, rawData: string) => Promise<QRScanHistory | null>;

  // History Management
  addToHistory: (scanData: QRScanHistory) => Promise<boolean>;
  updateHistory: (historyId: string, updates: Partial<QRScanHistory>) => Promise<boolean>;
  deleteFromHistory: (historyId: string) => Promise<boolean>;
  clearHistory: () => Promise<boolean>;
  exportHistory: (format: 'csv' | 'json' | 'excel') => Promise<string | null>;

  // Data Loading
  loadUserQRCodes: (refresh?: boolean) => Promise<boolean>;
  loadMoreQRCodes: () => Promise<boolean>;
  loadQRCodeById: (qrId: string) => Promise<QRCodeData | null>;
  loadScanHistory: () => Promise<boolean>;
  loadTemplates: () => Promise<boolean>;

  // Search & Filter
  searchQRCodes: (query: string) => void;
  setFilterType: (types: QRType[]) => void;
  setFilterActive: (active: boolean | null) => void;
  setSortBy: (field: 'date' | 'scans' | 'name' | 'type') => void;
  setSortOrder: (order: 'asc' | 'desc') => void;
  clearFilters: () => void;

  // Customization
  updateCustomization: (qrId: string, customization: Partial<QRCustomization>) => Promise<boolean>;
  resetCustomization: (qrId: string) => Promise<boolean>;
  saveAsTemplate: (customization: QRCustomization, name: string) => Promise<QRTemplate | null>;
  applyTemplate: (qrId: string, templateId: string) => Promise<boolean>;

  // Templates Management
  createTemplate: (templateData: Partial<QRTemplate>) => Promise<QRTemplate | null>;
  updateTemplate: (templateId: string, updates: Partial<QRTemplate>) => Promise<boolean>;
  deleteTemplate: (templateId: string) => Promise<boolean>;
  setDefaultTemplate: (templateId: string) => Promise<boolean>;

  // Analytics
  loadQRAnalytics: (qrId: string) => Promise<boolean>;
  loadGlobalAnalytics: () => Promise<boolean>;
  trackQRScan: (qrId: string, scanData: Partial<QRScanHistory>) => Promise<boolean>;
  trackQRGeneration: (qrId: string) => Promise<boolean>;

  // Camera & Scanner Controls
  requestCameraPermission: () => Promise<boolean>;
  toggleFlash: () => void;
  toggleAutoFocus: () => void;
  setScanBounds: (bounds: any) => void;
  resetScanBounds: () => void;

  // Export & Share
  exportQRCode: (qrId: string, options: QRGenerationOptions) => Promise<string | null>;
  shareQRCode: (qrId: string, options?: QRGenerationOptions) => Promise<boolean>;
  downloadQRCode: (qrId: string, options: QRGenerationOptions) => Promise<string | null>;
  printQRCode: (qrId: string, options: QRGenerationOptions) => Promise<boolean>;

  // Settings Management
  updateSettings: (newSettings: Partial<QRSettings>) => Promise<boolean>;
  resetSettings: () => Promise<boolean>;
  exportSettings: () => Promise<string | null>;
  importSettings: (settingsData: string) => Promise<boolean>;

  // Validation & Utilities
  validateQRData: (type: QRType, data: string) => { valid: boolean; error?: string };
  formatQRData: (type: QRType, data: any) => string;
  parseQRData: (data: string) => { type: QRType; parsed: any };
  estimateQRComplexity: (data: string) => 'low' | 'medium' | 'high' | 'ultra';

  // UI State Management
  setSelectedQR: (qr: QRCodeData | null) => void;
  setSelectedTemplate: (template: QRTemplate | null) => void;
  setActiveTab: (tab: 'generate' | 'scan' | 'history' | 'analytics') => void;
  togglePreview: () => void;
  toggleCustomization: () => void;
  toggleBatchGeneration: () => void;
  setGeneratedQR: (qr: QRCodeData | null) => void;

  // Storage Management
  syncQRToStorage: () => Promise<boolean>;
  loadQRFromStorage: () => Promise<boolean>;

  // Utilities
  clearError: () => void;
  clearCreateError: () => void;
  clearUpdateError: () => void;
  clearDeleteError: () => void;
  clearScanError: () => void;
  clearGenerationError: () => void;
  resetState: () => void;
}

// Combined QR Slice Type
export type QRSlice = QRState & QRActions;

// Default Customization
const defaultCustomization: QRCustomization = {
  size: 300,
  foregroundColor: '#000000',
  backgroundColor: '#FFFFFF',
  logoSize: 20,
  pattern: 'square',
  cornerStyle: 'square',
  dotStyle: 'square',
  margin: 20,
  errorCorrectionLevel: 'M',
};

// Default Settings
const defaultSettings: QRSettings = {
  defaultCustomization,
  autoSave: true,
  enableAnalytics: true,
  enableLocation: false,
  saveToGallery: false,
  defaultFormat: 'png',
  defaultSize: 300,
  enableVibration: true,
  enableSound: false,
  autoFocus: true,
  flashlight: false,
  scanTimeout: 10000,
  historyLimit: 1000,
  cloudSync: false,
};

// Create QR Slice
export const createQRSlice: StateCreator<
  QRSlice,
  [],
  [],
  QRSlice
> = (set, get) => ({
  // Initial State
  qrCodes: [],
  selectedQR: null,
  generatedQR: null,

  templates: [],
  selectedTemplate: null,
  customTemplates: [],

  scanHistory: [],
  lastScanned: null,
  isScannerActive: false,
  scanResults: [],

  isGenerating: false,
  isCustomizing: false,
  generationProgress: 0,
  batchProgress: 0,

  isLoading: false,
  isCreating: false,
  isUpdating: false,
  isDeleting: false,
  isScanning: false,
  isAnalyzing: false,
  isExporting: false,

  analytics: {},
  globalAnalytics: {
    totalGenerated: 0,
    totalScans: 0,
    uniqueScans: 0,
    topPerforming: null,
    scansByType: {
      card: 0,
      url: 0,
      text: 0,
      email: 0,
      phone: 0,
      sms: 0,
      wifi: 0,
      vcard: 0,
      location: 0,
      event: 0,
    },
    scansByLocation: [],
    scansByDevice: [],
    recentActivity: [],
  },

  searchQuery: '',
  filterType: [],
  filterActive: null,
  sortBy: 'date',
  sortOrder: 'desc',

  cameraPermission: 'undetermined',
  flashEnabled: false,
  autoFocusEnabled: true,
  scanBounds: null,

  settings: defaultSettings,

  exportProgress: 0,
  shareUrl: null,

  error: null,
  createError: null,
  updateError: null,
  deleteError: null,
  scanError: null,
  generationError: null,

  activeTab: 'generate',
  showPreview: false,
  showCustomization: false,
  showBatchGeneration: false,
  selectedHistory: [],

  currentPage: 1,
  totalPages: 1,
  hasMore: false,

  // QR Code Management
  createQRCode: async (type: QRType, data: string, customization?: Partial<QRCustomization>) => {
    try {
      set({ isCreating: true, createError: null, error: null });

      // Validate data
      const validation = get().validateQRData(type, data);
      if (!validation.valid) {
        throw new Error(validation.error || 'بيانات QR غير صحيحة');
      }

      // Generate unique ID
      const qrId = generateQRId();

      // Create new QR code
      const newQRCode: QRCodeData = {
        id: qrId,
        userId: 'current_user_id', // Get from auth state
        type,
        data,
        customization: { ...defaultCustomization, ...customization },
        analytics: {
          totalScans: 0,
          uniqueScans: 0,
          scansByDate: [],
          scansByDevice: [],
          scansByLocation: [],
        },
        isActive: true,
        name: generateQRName(type, data),
        description: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Call API
      const response = await mockCreateQRAPI(newQRCode);

      if (response.success && response.data) {
        const createdQR = response.data;

        // Update state
        set(state => ({
          qrCodes: [createdQR, ...state.qrCodes],
          selectedQR: createdQR,
          generatedQR: createdQR,
          globalAnalytics: {
            ...state.globalAnalytics,
            totalGenerated: state.globalAnalytics.totalGenerated + 1,
          },
          isCreating: false,
        }));

        // Track generation
        await get().trackQRGeneration(createdQR.id);

        // Save to storage
        await get().syncQRToStorage();

        return createdQR;
      } else {
        throw new Error(response.error || 'فشل في إنشاء رمز QR');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'حدث خطأ غير متوقع';
      set({
        createError: errorMessage,
        error: errorMessage,
        isCreating: false,
      });
      return null;
    }
  },

  updateQRCode: async (qrId: string, updates: Partial<QRCodeData>) => {
    try {
      set({ isUpdating: true, updateError: null, error: null });

      const existingQR = get().qrCodes.find(qr => qr.id === qrId);
      if (!existingQR) {
        throw new Error('رمز QR غير موجود');
      }

      const updatedQR = {
        ...existingQR,
        ...updates,
        updatedAt: new Date().toISOString(),
      };

      // Call API
      const response = await mockUpdateQRAPI(qrId, updates);

      if (response.success) {
        // Update state
        set(state => ({
          qrCodes: state.qrCodes.map(qr =>
            qr.id === qrId ? updatedQR : qr
          ),
          selectedQR: state.selectedQR?.id === qrId ? updatedQR : state.selectedQR,
          isUpdating: false,
        }));

        // Save to storage
        await get().syncQRToStorage();

        return true;
      } else {
        throw new Error(response.error || 'فشل في تحديث رمز QR');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'حدث خطأ غير متوقع';
      set({
        updateError: errorMessage,
        error: errorMessage,
        isUpdating: false,
      });
      return false;
    }
  },

  deleteQRCode: async (qrId: string) => {
    try {
      set({ isDeleting: true, deleteError: null, error: null });

      // Call API
      const response = await mockDeleteQRAPI(qrId);

      if (response.success) {
        // Update state
        set(state => ({
          qrCodes: state.qrCodes.filter(qr => qr.id !== qrId),
          selectedQR: state.selectedQR?.id === qrId ? null : state.selectedQR,
          globalAnalytics: {
            ...state.globalAnalytics,
            totalGenerated: Math.max(0, state.globalAnalytics.totalGenerated - 1),
          },
          isDeleting: false,
        }));

        // Save to storage
        await get().syncQRToStorage();

        return true;
      } else {
        throw new Error(response.error || 'فشل في حذف رمز QR');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'حدث خطأ غير متوقع';
      set({
        deleteError: errorMessage,
        error: errorMessage,
        isDeleting: false,
      });
      return false;
    }
  },

  duplicateQRCode: async (qrId: string) => {
    try {
      const existingQR = get().qrCodes.find(qr => qr.id === qrId);
      if (!existingQR) {
        throw new Error('رمز QR غير موجود');
      }

      const duplicatedQR = {
        ...existingQR,
        name: `${existingQR.name} - نسخة`,
        analytics: {
          totalScans: 0,
          uniqueScans: 0,
          scansByDate: [],
          scansByDevice: [],
          scansByLocation: [],
        },
      };

      return await get().createQRCode(duplicatedQR.type, duplicatedQR.data, duplicatedQR.customization);
    } catch (error) {
      console.error('Duplicate QR error:', error);
      return null;
    }
  },

  // Bulk Operations
  bulkDeleteQRCodes: async (qrIds: string[]) => {
    try {
      set({ isDeleting: true, error: null });

      const response = await mockBulkDeleteQRAPI(qrIds);

      if (response.success) {
        set(state => ({
          qrCodes: state.qrCodes.filter(qr => !qrIds.includes(qr.id)),
          globalAnalytics: {
            ...state.globalAnalytics,
            totalGenerated: Math.max(0, state.globalAnalytics.totalGenerated - qrIds.length),
          },
          isDeleting: false,
        }));

        await get().syncQRToStorage();
        return true;
      } else {
        throw new Error('فشل في حذف رموز QR');
      }
    } catch (error) {
      set({ error: 'فشل في حذف رموز QR', isDeleting: false });
      return false;
    }
  },

  bulkUpdateQRCodes: async (qrIds: string[], updates: Partial<QRCodeData>) => {
    try {
      set({ isUpdating: true, error: null });

      const response = await mockBulkUpdateQRAPI(qrIds, updates);

      if (response.success) {
        set(state => ({
          qrCodes: state.qrCodes.map(qr =>
            qrIds.includes(qr.id)
              ? { ...qr, ...updates, updatedAt: new Date().toISOString() }
              : qr
          ),
          isUpdating: false,
        }));

        await get().syncQRToStorage();
        return true;
      } else {
        throw new Error('فشل في تحديث رموز QR');
      }
    } catch (error) {
      set({ error: 'فشل في تحديث رموز QR', isUpdating: false });
      return false;
    }
  },

  bulkActivateQRCodes: async (qrIds: string[]) => {
    return await get().bulkUpdateQRCodes(qrIds, { isActive: true });
  },

  bulkDeactivateQRCodes: async (qrIds: string[]) => {
    return await get().bulkUpdateQRCodes(qrIds, { isActive: false });
  },

  bulkExportQRCodes: async (qrIds: string[], options: QRGenerationOptions) => {
    try {
      set({ isExporting: true, exportProgress: 0 });

      // Simulate export progress
      const progressInterval = setInterval(() => {
        set(state => ({
          exportProgress: Math.min(state.exportProgress + 10, 90),
        }));
      }, 200);

      const response = await mockBulkExportQRAPI(qrIds, options);

      clearInterval(progressInterval);

      if (response.success && response.data) {
        set({
          exportProgress: 100,
          isExporting: false,
        });

        return response.data.downloadUrl;
      }

      set({ isExporting: false, exportProgress: 0 });
      return null;
    } catch (error) {
      set({ isExporting: false, exportProgress: 0 });
      console.error('Bulk export QR error:', error);
      return null;
    }
  },

  // Generation
  generateQR: async (type: QRType, data: string, options?: QRGenerationOptions) => {
    try {
      set({ isGenerating: true, generationProgress: 0, generationError: null });

      // Validate data
      const validation = get().validateQRData(type, data);
      if (!validation.valid) {
        throw new Error(validation.error || 'بيانات QR غير صحيحة');
      }

      // Simulate generation progress
      const progressInterval = setInterval(() => {
        set(state => ({
          generationProgress: Math.min(state.generationProgress + 15, 90),
        }));
      }, 100);

      const response = await mockGenerateQRAPI(type, data, options);

      clearInterval(progressInterval);

      if (response.success && response.data) {
        set({
          generationProgress: 100,
          isGenerating: false,
        });

        return response.data.qrImageUrl;
      } else {
        throw new Error('فشل في توليد رمز QR');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'حدث خطأ غير متوقع';
      set({
        generationError: errorMessage,
        isGenerating: false,
        generationProgress: 0,
      });
      return null;
    }
  },

  generateBatchQR: async (type: QRType, dataList: string[], options: QRGenerationOptions) => {
    try {
      set({ isGenerating: true, batchProgress: 0, generationError: null });

      const totalItems = dataList.length;
      const results: string[] = [];

      for (let i = 0; i < totalItems; i++) {
        const data = dataList[i];

        // Update progress
        set({
          batchProgress: Math.round(((i + 1) / totalItems) * 100),
        });

        const qrUrl = await get().generateQR(type, data, {
          ...options,
          size: options.size || 300,
          format: options.format || 'png',
        });

        if (qrUrl) {
          results.push(qrUrl);
        }

        // Small delay to show progress
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      set({
        isGenerating: false,
        batchProgress: 100,
      });

      return results;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'حدث خطأ في التوليد المجمع';
      set({
        generationError: errorMessage,
        isGenerating: false,
        batchProgress: 0,
      });
      return null;
    }
  },

  regenerateQR: async (qrId: string, options?: QRGenerationOptions) => {
    const qr = get().qrCodes.find(q => q.id === qrId);
    if (!qr) return null;

    return await get().generateQR(qr.type, qr.data, options);
  },

  previewQR: async (type: QRType, data: string, customization: QRCustomization) => {
    try {
      const response = await mockPreviewQRAPI(type, data, customization);

      if (response.success && response.data) {
        return response.data.previewUrl;
      }
      return null;
    } catch (error) {
      console.error('Preview QR error:', error);
      return null;
    }
  },

  // Scanning
  startScanner: async () => {
    try {
      // Request camera permission
      const hasPermission = await get().requestCameraPermission();
      if (!hasPermission) {
        throw new Error('لا توجد صلاحية للكاميرا');
      }

      set({
        isScannerActive: true,
        scanError: null,
        activeTab: 'scan',
      });

      return true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'فشل في تشغيل الماسح';
      set({
        scanError: errorMessage,
        isScannerActive: false,
      });
      return false;
    }
  },

  stopScanner: () => {
    set({ isScannerActive: false });
  },

  scanQRCode: async (imageUri: string) => {
    try {
      set({ isScanning: true, scanError: null });

      const response = await mockScanQRAPI(imageUri);

      if (response.success && response.data) {
        const scanResult = response.data;

        // Process scanned data
        const processedResult = await get().processScannedData(scanResult.data, scanResult.rawData);

        if (processedResult) {
          // Add to history
          await get().addToHistory(processedResult);

          set({
            lastScanned: processedResult,
            isScanning: false,
          });

          return processedResult;
        }
      } else {
        throw new Error('لم يتم العثور على رمز QR صالح');
      }

      set({ isScanning: false });
      return null;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'حدث خطأ في المسح';
      set({
        scanError: errorMessage,
        isScanning: false,
      });
      return null;
    }
  },

  processScannedData: async (data: string, rawData: string) => {
    try {
      // Parse QR data
      const parsed = get().parseQRData(data);

      // Create scan history entry
      const scanHistory: QRScanHistory = {
        id: generateScanId(),
        type: parsed.type,
        data,
        rawData,
        scannedAt: new Date().toISOString(),
        deviceType: 'mobile', // You can detect actual device type
        isOwn: false, // Check if this QR belongs to current user
        metadata: parsed.parsed,
      };

      // Check if this is our own QR
      const ownQR = get().qrCodes.find(qr => qr.data === data);
      if (ownQR) {
        scanHistory.isOwn = true;
        scanHistory.qrId = ownQR.id;

        // Track scan for analytics
        await get().trackQRScan(ownQR.id, scanHistory);
      }

      return scanHistory;
    } catch (error) {
      console.error('Process scanned data error:', error);
      return null;
    }
  },

  // History Management
  addToHistory: async (scanData: QRScanHistory) => {
    try {
      set(state => ({
        scanHistory: [scanData, ...state.scanHistory.slice(0, state.settings.historyLimit - 1)],
        globalAnalytics: {
          ...state.globalAnalytics,
          totalScans: state.globalAnalytics.totalScans + 1,
          recentActivity: [scanData, ...state.globalAnalytics.recentActivity.slice(0, 9)],
        },
      }));

      // Save to storage
      await AsyncStorage.setItem(STORAGE_KEYS.QR_HISTORY, JSON.stringify(get().scanHistory));

      return true;
    } catch (error) {
      console.error('Add to history error:', error);
      return false;
    }
  },

  updateHistory: async (historyId: string, updates: Partial<QRScanHistory>) => {
    try {
      set(state => ({
        scanHistory: state.scanHistory.map(item =>
          item.id === historyId ? { ...item, ...updates } : item
        ),
      }));

      await AsyncStorage.setItem(STORAGE_KEYS.QR_HISTORY, JSON.stringify(get().scanHistory));
      return true;
    } catch (error) {
      console.error('Update history error:', error);
      return false;
    }
  },

  deleteFromHistory: async (historyId: string) => {
    try {
      set(state => ({
        scanHistory: state.scanHistory.filter(item => item.id !== historyId),
      }));

      await AsyncStorage.setItem(STORAGE_KEYS.QR_HISTORY, JSON.stringify(get().scanHistory));
      return true;
    } catch (error) {
      console.error('Delete from history error:', error);
      return false;
    }
  },

  clearHistory: async () => {
    try {
      set({ scanHistory: [] });
      await AsyncStorage.removeItem(STORAGE_KEYS.QR_HISTORY);
      return true;
    } catch (error) {
      console.error('Clear history error:', error);
      return false;
    }
  },

  exportHistory: async (format: 'csv' | 'json' | 'excel') => {
    try {
      const { scanHistory } = get();
      const response = await mockExportHistoryAPI(scanHistory, format);

      if (response.success && response.data) {
        return response.data.downloadUrl;
      }
      return null;
    } catch (error) {
      console.error('Export history error:', error);
      return null;
    }
  },

  // Data Loading
  loadUserQRCodes: async (refresh = false) => {
    try {
      set({ isLoading: true, error: null });

      if (!refresh) {
        // Try loading from storage first
        await get().loadQRFromStorage();
      }

      // Load from API
      const response = await mockLoadUserQRCodesAPI();

      if (response.success && response.data) {
        set({
          qrCodes: response.data.data,
          currentPage: response.data.page,
          totalPages: response.data.totalPages,
          hasMore: response.data.hasMore,
          isLoading: false,
        });

        // Load related data
        await Promise.all([
          get().loadGlobalAnalytics(),
          get().loadScanHistory(),
          get().loadTemplates(),
        ]);

        // Save to storage
        await get().syncQRToStorage();
        return true;
      } else {
        throw new Error('فشل في تحميل رموز QR');
      }
    } catch (error) {
      set({ error: 'فشل في تحميل رموز QR', isLoading: false });
      return false;
    }
  },

  loadMoreQRCodes: async () => {
    try {
      const { currentPage, hasMore, isLoading } = get();

      if (!hasMore || isLoading) return false;

      set({ isLoading: true });

      const response = await mockLoadUserQRCodesAPI(currentPage + 1);

      if (response.success && response.data) {
        set(state => ({
          qrCodes: [...state.qrCodes, ...response.data.data],
          currentPage: response.data.page,
          totalPages: response.data.totalPages,
          hasMore: response.data.hasMore,
          isLoading: false,
        }));

        return true;
      } else {
        throw new Error('فشل في تحميل المزيد من رموز QR');
      }
    } catch (error) {
      set({ error: 'فشل في تحميل المزيد من رموز QR', isLoading: false });
      return false;
    }
  },

  loadQRCodeById: async (qrId: string) => {
    try {
      // Check local state first
      const existingQR = get().qrCodes.find(qr => qr.id === qrId);
      if (existingQR) {
        return existingQR;
      }

      // Load from API
      const response = await mockLoadQRByIdAPI(qrId);

      if (response.success && response.data) {
        const qr = response.data;

        // Add to state
        set(state => ({
          qrCodes: [...state.qrCodes, qr],
        }));

        return qr;
      } else {
        throw new Error('رمز QR غير موجود');
      }
    } catch (error) {
      console.error('Load QR by ID error:', error);
      return null;
    }
  },

  loadScanHistory: async () => {
    try {
      const historyData = await AsyncStorage.getItem(STORAGE_KEYS.QR_HISTORY);
      if (historyData) {
        const history = JSON.parse(historyData);
        set({ scanHistory: history });
      }
      return true;
    } catch (error) {
      console.error('Load scan history error:', error);
      return false;
    }
  },

  loadTemplates: async () => {
    try {
      const response = await mockLoadQRTemplatesAPI();

      if (response.success && response.data) {
        set({ templates: response.data });

        // Save to storage
        await AsyncStorage.setItem(STORAGE_KEYS.QR_TEMPLATES, JSON.stringify(response.data));
        return true;
      }
      return false;
    } catch (error) {
      console.error('Load templates error:', error);
      return false;
    }
  },

  // Search & Filter
  searchQRCodes: (query: string) => {
    set({ searchQuery: query });
  },

  setFilterType: (types: QRType[]) => {
    set({ filterType: types });
  },

  setFilterActive: (active: boolean | null) => {
    set({ filterActive: active });
  },

  setSortBy: (field: 'date' | 'scans' | 'name' | 'type') => {
    set({ sortBy: field });
  },

  setSortOrder: (order: 'asc' | 'desc') => {
    set({ sortOrder: order });
  },

  clearFilters: () => {
    set({
      searchQuery: '',
      filterType: [],
      filterActive: null,
      sortBy: 'date',
      sortOrder: 'desc',
    });
  },

  // Customization
  updateCustomization: async (qrId: string, customization: Partial<QRCustomization>) => {
    const qr = get().qrCodes.find(q => q.id === qrId);
    if (!qr) return false;

    const updatedCustomization = { ...qr.customization, ...customization };
    return await get().updateQRCode(qrId, { customization: updatedCustomization });
  },

  resetCustomization: async (qrId: string) => {
    return await get().updateQRCode(qrId, { customization: defaultCustomization });
  },

  saveAsTemplate: async (customization: QRCustomization, name: string) => {
    try {
      const newTemplate: QRTemplate = {
        id: generateTemplateId(),
        name,
        category: 'custom',
        customization,
        isDefault: false,
        isPremium: false,
        preview: 'custom_preview.png',
        createdAt: new Date().toISOString(),
      };

      const response = await mockCreateQRTemplateAPI(newTemplate);

      if (response.success && response.data) {
        set(state => ({
          customTemplates: [...state.customTemplates, response.data],
        }));

        return response.data;
      }
      return null;
    } catch (error) {
      console.error('Save as template error:', error);
      return null;
    }
  },

  applyTemplate: async (qrId: string, templateId: string) => {
    const template = get().templates.find(t => t.id === templateId) ||
                    get().customTemplates.find(t => t.id === templateId);

    if (!template) return false;

    return await get().updateCustomization(qrId, template.customization);
  },

  // Templates Management
  createTemplate: async (templateData: Partial<QRTemplate>) => {
    try {
      const newTemplate: QRTemplate = {
        id: generateTemplateId(),
        name: templateData.name || 'قالب مخصص',
        category: templateData.category || 'custom',
        customization: templateData.customization || defaultCustomization,
        isDefault: false,
        isPremium: false,
        preview: 'custom_preview.png',
        createdAt: new Date().toISOString(),
      };

      const response = await mockCreateQRTemplateAPI(newTemplate);

      if (response.success && response.data) {
        set(state => ({
          customTemplates: [...state.customTemplates, response.data],
        }));

        return response.data;
      }
      return null;
    } catch (error) {
      console.error('Create template error:', error);
      return null;
    }
  },

  updateTemplate: async (templateId: string, updates: Partial<QRTemplate>) => {
    try {
      const response = await mockUpdateQRTemplateAPI(templateId, updates);

      if (response.success) {
        set(state => ({
          customTemplates: state.customTemplates.map(template =>
            template.id === templateId
              ? { ...template, ...updates }
              : template
          ),
        }));

        return true;
      }
      return false;
    } catch (error) {
      console.error('Update template error:', error);
      return false;
    }
  },

  deleteTemplate: async (templateId: string) => {
    try {
      const response = await mockDeleteQRTemplateAPI(templateId);

      if (response.success) {
        set(state => ({
          customTemplates: state.customTemplates.filter(template => template.id !== templateId),
          selectedTemplate: state.selectedTemplate?.id === templateId ? null : state.selectedTemplate,
        }));

        return true;
      }
      return false;
    } catch (error) {
      console.error('Delete template error:', error);
      return false;
    }
  },

  setDefaultTemplate: async (templateId: string) => {
    try {
      const template = get().templates.find(t => t.id === templateId) ||
                      get().customTemplates.find(t => t.id === templateId);

      if (!template) return false;

      return await get().updateSettings({
        defaultCustomization: template.customization
      });
    } catch (error) {
      console.error('Set default template error:', error);
      return false;
    }
  },

  // Analytics
  loadQRAnalytics: async (qrId: string) => {
    try {
      const response = await mockLoadQRAnalyticsAPI(qrId);

      if (response.success && response.data) {
        set(state => ({
          analytics: {
            ...state.analytics,
            [qrId]: response.data,
          },
        }));

        return true;
      }
      return false;
    } catch (error) {
      console.error('Load QR analytics error:', error);
      return false;
    }
  },

  loadGlobalAnalytics: async () => {
    try {
      const response = await mockLoadGlobalQRAnalyticsAPI();

      if (response.success && response.data) {
        set({ globalAnalytics: response.data });
        return true;
      }
      return false;
    } catch (error) {
      console.error('Load global analytics error:', error);
      return false;
    }
  },

  trackQRScan: async (qrId: string, scanData: Partial<QRScanHistory>) => {
    try {
      const response = await mockTrackQRScanAPI(qrId, scanData);

      if (response.success) {
        // Update local QR analytics
        set(state => ({
          qrCodes: state.qrCodes.map(qr =>
            qr.id === qrId
              ? {
                  ...qr,
                  analytics: {
                    ...qr.analytics,
                    totalScans: qr.analytics.totalScans + 1,
                  },
                }
              : qr
          ),
        }));

        return true;
      }
      return false;
    } catch (error) {
      console.error('Track QR scan error:', error);
      return false;
    }
  },

  trackQRGeneration: async (qrId: string) => {
    try {
      const response = await mockTrackQRGenerationAPI(qrId);
      return response.success;
    } catch (error) {
      console.error('Track QR generation error:', error);
      return false;
    }
  },

  // Camera & Scanner Controls
  requestCameraPermission: async () => {
    try {
      // Implement actual permission request
      // const { status } = await Camera.requestCameraPermissionsAsync();
      // const granted = status === 'granted';

      const granted = true; // Mock for now

      set({
        cameraPermission: granted ? 'granted' : 'denied'
      });

      return granted;
    } catch (error) {
      console.error('Request camera permission error:', error);
      set({ cameraPermission: 'denied' });
      return false;
    }
  },

  toggleFlash: () => {
    set(state => ({ flashEnabled: !state.flashEnabled }));
  },

  toggleAutoFocus: () => {
    set(state => ({ autoFocusEnabled: !state.autoFocusEnabled }));
  },

  setScanBounds: (bounds: any) => {
    set({ scanBounds: bounds });
  },

  resetScanBounds: () => {
    set({ scanBounds: null });
  },

  // Export & Share
  exportQRCode: async (qrId: string, options: QRGenerationOptions) => {
    try {
      set({ isExporting: true, exportProgress: 0 });

      const response = await mockExportQRAPI(qrId, options);

      if (response.success && response.data) {
        set({
          exportProgress: 100,
          isExporting: false,
        });

        return response.data.downloadUrl;
      }

      set({ isExporting: false, exportProgress: 0 });
      return null;
    } catch (error) {
      set({ isExporting: false, exportProgress: 0 });
      console.error('Export QR error:', error);
      return null;
    }
  },

  shareQRCode: async (qrId: string, options?: QRGenerationOptions) => {
    try {
      const exportUrl = await get().exportQRCode(qrId, options || {
        size: 300,
        format: 'png',
        quality: 'high',
        transparent: false,
        margin: 20,
        embedLogo: false,
        logoSize: 20,
      });

      if (exportUrl) {
        // Implement sharing functionality
        // await Share.share({ url: exportUrl });

        set({ shareUrl: exportUrl });
        return true;
      }

      return false;
    } catch (error) {
      console.error('Share QR error:', error);
      return false;
    }
  },

  downloadQRCode: async (qrId: string, options: QRGenerationOptions) => {
    try {
      const downloadUrl = await get().exportQRCode(qrId, options);

      if (downloadUrl) {
        // Trigger download
        // You can implement file download here
        return downloadUrl;
      }

      return null;
    } catch (error) {
      console.error('Download QR error:', error);
      return null;
    }
  },

  printQRCode: async (qrId: string, options: QRGenerationOptions) => {
    try {
      const printUrl = await get().exportQRCode(qrId, {
        ...options,
        format: 'pdf',
        quality: 'ultra',
      });

      if (printUrl) {
        // Implement printing functionality
        // await Print.printAsync({ uri: printUrl });
        return true;
      }

      return false;
    } catch (error) {
      console.error('Print QR error:', error);
      return false;
    }
  },

  // Settings Management
  updateSettings: async (newSettings: Partial<QRSettings>) => {
    try {
      const updatedSettings = { ...get().settings, ...newSettings };

      set({ settings: updatedSettings });
      await AsyncStorage.setItem(STORAGE_KEYS.QR_SETTINGS, JSON.stringify(updatedSettings));

      return true;
    } catch (error) {
      console.error('Update settings error:', error);
      return false;
    }
  },

  resetSettings: async () => {
    return await get().updateSettings(defaultSettings);
  },

  exportSettings: async () => {
    try {
      const { settings } = get();
      const settingsJson = JSON.stringify(settings, null, 2);

      // Create downloadable file
      const response = await mockExportSettingsAPI(settingsJson);

      if (response.success && response.data) {
        return response.data.downloadUrl;
      }
      return null;
    } catch (error) {
      console.error('Export settings error:', error);
      return null;
    }
  },

  importSettings: async (settingsData: string) => {
    try {
      const settings = JSON.parse(settingsData);
      return await get().updateSettings(settings);
    } catch (error) {
      console.error('Import settings error:', error);
      return false;
    }
  },

  // Validation & Utilities
  validateQRData: (type: QRType, data: string) => {
    switch (type) {
      case 'url':
        try {
          new URL(data);
          return { valid: true };
        } catch {
          return { valid: false, error: 'رابط غير صحيح' };
        }

      case 'email':
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(data)
          ? { valid: true }
          : { valid: false, error: 'بريد إلكتروني غير صحيح' };

      case 'phone':
        const phoneRegex = /^\+?[\d\s\-\(\)]+$/;
        return phoneRegex.test(data)
          ? { valid: true }
          : { valid: false, error: 'رقم هاتف غير صحيح' };

      case 'text':
        return data.length > 0
          ? { valid: true }
          : { valid: false, error: 'النص لا يمكن أن يكون فارغاً' };

      default:
        return { valid: true };
    }
  },

  formatQRData: (type: QRType, data: any) => {
    switch (type) {
      case 'url':
        return data.startsWith('http') ? data : `https://${data}`;

      case 'email':
        return `mailto:${data}`;

      case 'phone':
        return `tel:${data}`;

      case 'sms':
        return `sms:${data.phone}?body=${encodeURIComponent(data.message || '')}`;

      case 'wifi':
        return `WIFI:T:${data.security};S:${data.ssid};P:${data.password};H:${data.hidden ? 'true' : 'false'};;`;

      case 'vcard':
        return `BEGIN:VCARD\nVERSION:3.0\nFN:${data.name}\nTEL:${data.phone}\nEMAIL:${data.email}\nEND:VCARD`;

      case 'location':
        return `geo:${data.lat},${data.lng}`;

      case 'event':
        return `BEGIN:VEVENT\nSUMMARY:${data.title}\nDTSTART:${data.start}\nDTEND:${data.end}\nLOCATION:${data.location}\nEND:VEVENT`;

      default:
        return String(data);
    }
  },

  parseQRData: (data: string) => {
    // URL
    if (data.match(/^https?:\/\//)) {
      return { type: 'url' as QRType, parsed: { url: data } };
    }

    // Email
    if (data.startsWith('mailto:')) {
      return { type: 'email' as QRType, parsed: { email: data.replace('mailto:', '') } };
    }

    // Phone
    if (data.startsWith('tel:')) {
      return { type: 'phone' as QRType, parsed: { phone: data.replace('tel:', '') } };
    }

    // SMS
    if (data.startsWith('sms:')) {
      const parts = data.replace('sms:', '').split('?');
      const phone = parts[0];
      const message = parts[1] ? decodeURIComponent(parts[1].replace('body=', '')) : '';
      return { type: 'sms' as QRType, parsed: { phone, message } };
    }

    // WiFi
    if (data.startsWith('WIFI:')) {
      const parts = data.split(';');
      const wifi: any = {};
      parts.forEach(part => {
        const [key, value] = part.split(':');
        if (key && value) {
          switch (key) {
            case 'T': wifi.security = value; break;
            case 'S': wifi.ssid = value; break;
            case 'P': wifi.password = value; break;
            case 'H': wifi.hidden = value === 'true'; break;
          }
        }
      });
      return { type: 'wifi' as QRType, parsed: wifi };
    }

    // VCard
    if (data.startsWith('BEGIN:VCARD')) {
      const lines = data.split('\n');
      const vcard: any = {};
      lines.forEach(line => {
        if (line.startsWith('FN:')) vcard.name = line.replace('FN:', '');
        if (line.startsWith('TEL:')) vcard.phone = line.replace('TEL:', '');
        if (line.startsWith('EMAIL:')) vcard.email = line.replace('EMAIL:', '');
      });
      return { type: 'vcard' as QRType, parsed: vcard };
    }

    // Location
    if (data.startsWith('geo:')) {
      const coords = data.replace('geo:', '').split(',');
      return { type: 'location' as QRType, parsed: { lat: coords[0], lng: coords[1] } };
    }

    // Event
    if (data.startsWith('BEGIN:VEVENT')) {
      const lines = data.split('\n');
      const event: any = {};
      lines.forEach(line => {
        if (line.startsWith('SUMMARY:')) event.title = line.replace('SUMMARY:', '');
        if (line.startsWith('DTSTART:')) event.start = line.replace('DTSTART:', '');
        if (line.startsWith('DTEND:')) event.end = line.replace('DTEND:', '');
        if (line.startsWith('LOCATION:')) event.location = line.replace('LOCATION:', '');
      });
      return { type: 'event' as QRType, parsed: event };
    }

    // Default to text
    return { type: 'text' as QRType, parsed: { text: data } };
  },

  estimateQRComplexity: (data: string) => {
    const length = data.length;
    if (length < 50) return 'low';
    if (length < 150) return 'medium';
    if (length < 300) return 'high';
    return 'ultra';
  },

  // UI State Management
  setSelectedQR: (qr: QRCodeData | null) => {
    set({ selectedQR: qr });
  },

  setSelectedTemplate: (template: QRTemplate | null) => {
    set({ selectedTemplate: template });
  },

  setActiveTab: (tab: 'generate' | 'scan' | 'history' | 'analytics') => {
    set({ activeTab: tab });
  },

  togglePreview: () => {
    set(state => ({ showPreview: !state.showPreview }));
  },

  toggleCustomization: () => {
    set(state => ({ showCustomization: !state.showCustomization }));
  },

  toggleBatchGeneration: () => {
    set(state => ({ showBatchGeneration: !state.showBatchGeneration }));
  },

  setGeneratedQR: (qr: QRCodeData | null) => {
    set({ generatedQR: qr });
  },

  // Storage Management
  syncQRToStorage: async () => {
    try {
      const { qrCodes, analytics, globalAnalytics } = get();
      await AsyncStorage.multiSet([
        [STORAGE_KEYS.QR_CODES, JSON.stringify(qrCodes)],
        [STORAGE_KEYS.QR_ANALYTICS, JSON.stringify(analytics)],
      ]);
      return true;
    } catch (error) {
      console.error('Sync QR to storage error:', error);
      return false;
    }
  },

  loadQRFromStorage: async () => {
    try {
      const stored = await AsyncStorage.multiGet([
        STORAGE_KEYS.QR_CODES,
        STORAGE_KEYS.QR_ANALYTICS,
        STORAGE_KEYS.QR_SETTINGS,
      ]);

      const [
        [, qrCodesData],
        [, analyticsData],
        [, settingsData],
      ] = stored;

      if (qrCodesData) {
        const qrCodes = JSON.parse(qrCodesData);
        set({ qrCodes });
      }

      if (analyticsData) {
        const analytics = JSON.parse(analyticsData);
        set({ analytics });
      }

      if (settingsData) {
        const settings = JSON.parse(settingsData);
        set({ settings });
      }

      return true;
    } catch (error) {
      console.error('Load QR from storage error:', error);
      return false;
    }
  },

  // Utilities
  clearError: () => set({ error: null }),
  clearCreateError: () => set({ createError: null }),
  clearUpdateError: () => set({ updateError: null }),
  clearDeleteError: () => set({ deleteError: null }),
  clearScanError: () => set({ scanError: null }),
  clearGenerationError: () => set({ generationError: null }),

  resetState: () => {
    set({
      qrCodes: [],
      selectedQR: null,
      generatedQR: null,
      templates: [],
      selectedTemplate: null,
      customTemplates: [],
      scanHistory: [],
      lastScanned: null,
      isScannerActive: false,
      scanResults: [],
      isGenerating: false,
      isCustomizing: false,
      generationProgress: 0,
      batchProgress: 0,
      isLoading: false,
      isCreating: false,
      isUpdating: false,
      isDeleting: false,
      isScanning: false,
      isAnalyzing: false,
      isExporting: false,
      analytics: {},
      globalAnalytics: {
        totalGenerated: 0,
        totalScans: 0,
        uniqueScans: 0,
        topPerforming: null,
        scansByType: {
          card: 0, url: 0, text: 0, email: 0, phone: 0,
          sms: 0, wifi: 0, vcard: 0, location: 0, event: 0,
        },
        scansByLocation: [],
        scansByDevice: [],
        recentActivity: [],
      },
      searchQuery: '',
      filterType: [],
      filterActive: null,
      sortBy: 'date',
      sortOrder: 'desc',
      cameraPermission: 'undetermined',
      flashEnabled: false,
      autoFocusEnabled: true,
      scanBounds: null,
      settings: defaultSettings,
      exportProgress: 0,
      shareUrl: null,
      error: null,
      createError: null,
      updateError: null,
      deleteError: null,
      scanError: null,
      generationError: null,
      activeTab: 'generate',
      showPreview: false,
      showCustomization: false,
      showBatchGeneration: false,
      selectedHistory: [],
      currentPage: 1,
      totalPages: 1,
      hasMore: false,
    });
  },
});

// Utility Functions
const generateQRId = (): string => {
  return 'qr_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
};

const generateScanId = (): string => {
  return 'scan_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
};

const generateTemplateId = (): string => {
  return 'template_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
};

const generateQRName = (type: QRType, data: string): string => {
  const typeNames = {
    card: 'بطاقة شخصية',
    url: 'رابط ويب',
    text: 'نص',
    email: 'بريد إلكتروني',
    phone: 'رقم هاتف',
    sms: 'رسالة نصية',
    wifi: 'شبكة WiFi',
    vcard: 'بطاقة اتصال',
    location: 'موقع',
    event: 'حدث',
  };

  return `${typeNames[type]} - ${new Date().toLocaleDateString('ar-SA')}`;
};

// Mock API Functions (replace with real API calls)
const mockCreateQRAPI = async (qr: QRCodeData): Promise<ApiResponse<QRCodeData>> => {
  await new Promise(resolve => setTimeout(resolve, 1200));
  return { success: true, data: qr };
};

const mockUpdateQRAPI = async (qrId: string, updates: Partial<QRCodeData>): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 800));
  return { success: true, data: undefined };
};

const mockDeleteQRAPI = async (qrId: string): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 600));
  return { success: true, data: undefined };
};

const mockBulkDeleteQRAPI = async (qrIds: string[]): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  return { success: true, data: undefined };
};

const mockBulkUpdateQRAPI = async (qrIds: string[], updates: Partial<QRCodeData>): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 1200));
  return { success: true, data: undefined };
};

const mockBulkExportQRAPI = async (qrIds: string[], options: QRGenerationOptions): Promise<ApiResponse<{ downloadUrl: string }>> => {
  await new Promise(resolve => setTimeout(resolve, 2000));
  return {
    success: true,
    data: { downloadUrl: 'https://api.mazyone.com/export/qr-batch.zip' },
  };
};

const mockGenerateQRAPI = async (type: QRType, data: string, options?: QRGenerationOptions): Promise<ApiResponse<{ qrImageUrl: string }>> => {
  await new Promise(resolve => setTimeout(resolve, 1500));
  return {
    success: true,
    data: { qrImageUrl: `https://api.qrserver.com/v1/create-qr-code/?size=${options?.size || 300}x${options?.size || 300}&data=${encodeURIComponent(data)}` },
  };
};

const mockPreviewQRAPI = async (type: QRType, data: string, customization: QRCustomization): Promise<ApiResponse<{ previewUrl: string }>> => {
  await new Promise(resolve => setTimeout(resolve, 800));
  return {
    success: true,
    data: { previewUrl: `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(data)}` },
  };
};

const mockScanQRAPI = async (imageUri: string): Promise<ApiResponse<{ data: string; rawData: string }>> => {
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Mock scan result
  return {
    success: true,
    data: {
      data: 'https://mazyone.com',
      rawData: 'https://mazyone.com',
    },
  };
};

const mockLoadUserQRCodesAPI = async (page = 1): Promise<ApiResponse<PaginatedResponse<QRCodeData>>> => {
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Mock QR codes data
  const mockQRCodes: QRCodeData[] = [
    {
      id: 'qr_1',
      userId: 'user_1',
      type: 'card',
      data: 'https://mazyone.com/card/ahmed-mohammed',
      customization: defaultCustomization,
      analytics: {
        totalScans: 245,
        uniqueScans: 189,
        scansByDate: [
          { date: '2024-12-15', value: 15 },
          { date: '2024-12-14', value: 23 },
        ],
        scansByDevice: [
          { deviceType: 'mobile', count: 180, percentage: 73.5 },
          { deviceType: 'desktop', count: 65, percentage: 26.5 },
        ],
        scansByLocation: [
          { country: 'السعودية', count: 156, percentage: 63.7 },
          { country: 'الإمارات', count: 45, percentage: 18.4 },
        ],
      },
      isActive: true,
      name: 'بطاقة أحمد محمد',
      description: 'بطاقة تعريفية شخصية',
      createdAt: '2024-11-01T10:00:00Z',
      updatedAt: '2024-12-15T08:00:00Z',
    },
    {
      id: 'qr_2',
      userId: 'user_1',
      type: 'url',
      data: 'https://mazyone.com',
      customization: {
        ...defaultCustomization,
        foregroundColor: '#006BE3',
        pattern: 'rounded',
      },
      analytics: {
        totalScans: 89,
        uniqueScans: 67,
        scansByDate: [
          { date: '2024-12-15', value: 8 },
          { date: '2024-12-14', value: 12 },
        ],
        scansByDevice: [],
        scansByLocation: [],
      },
      isActive: true,
      name: 'موقع مزيون',
      description: 'رابط للموقع الرسمي',
      createdAt: '2024-11-15T14:30:00Z',
      updatedAt: '2024-12-10T12:00:00Z',
    },
  ];

  return {
    success: true,
    data: {
      data: mockQRCodes,
      total: mockQRCodes.length,
      page,
      limit: 20,
      totalPages: 1,
      hasMore: false,
    },
  };
};

const mockLoadQRByIdAPI = async (qrId: string): Promise<ApiResponse<QRCodeData>> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  return { success: false, error: 'رمز QR غير موجود' };
};

const mockLoadQRTemplatesAPI = async (): Promise<ApiResponse<QRTemplate[]>> => {
  await new Promise(resolve => setTimeout(resolve, 800));

  const mockTemplates: QRTemplate[] = [
    {
      id: 'template_1',
      name: 'كلاسيكي',
      category: 'business',
      customization: defaultCustomization,
      isDefault: true,
      isPremium: false,
      preview: 'classic_template.png',
      createdAt: '2024-01-01T10:00:00Z',
    },
    {
      id: 'template_2',
      name: 'ملون',
      category: 'personal',
      customization: {
        ...defaultCustomization,
        foregroundColor: '#006BE3',
        pattern: 'rounded',
      },
      isDefault: false,
      isPremium: true,
      preview: 'colorful_template.png',
      createdAt: '2024-01-01T10:00:00Z',
    },
  ];

  return { success: true, data: mockTemplates };
};

const mockCreateQRTemplateAPI = async (template: QRTemplate): Promise<ApiResponse<QRTemplate>> => {
  await new Promise(resolve => setTimeout(resolve, 600));
  return { success: true, data: template };
};

const mockUpdateQRTemplateAPI = async (templateId: string, updates: Partial<QRTemplate>): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  return { success: true, data: undefined };
};

const mockDeleteQRTemplateAPI = async (templateId: string): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  return { success: true, data: undefined };
};

const mockLoadQRAnalyticsAPI = async (qrId: string): Promise<ApiResponse<QRAnalytics>> => {
  await new Promise(resolve => setTimeout(resolve, 800));

  const mockAnalytics: QRAnalytics = {
    totalScans: 245,
    uniqueScans: 189,
    scansByDate: [
      { date: '2024-12-15', value: 15 },
      { date: '2024-12-14', value: 23 },
      { date: '2024-12-13', value: 18 },
    ],
    scansByDevice: [
      { deviceType: 'mobile', count: 180, percentage: 73.5 },
      { deviceType: 'desktop', count: 65, percentage: 26.5 },
    ],
    scansByLocation: [
      { country: 'السعودية', count: 156, percentage: 63.7 },
      { country: 'الإمارات', count: 45, percentage: 18.4 },
      { country: 'الكويت', count: 44, percentage: 18.0 },
    ],
    lastScannedAt: '2024-12-15T14:30:00Z',
  };

  return { success: true, data: mockAnalytics };
};

const mockLoadGlobalQRAnalyticsAPI = async (): Promise<ApiResponse<any>> => {
  await new Promise(resolve => setTimeout(resolve, 1000));

  const mockGlobalAnalytics = {
    totalGenerated: 47,
    totalScans: 1834,
    uniqueScans: 1256,
    topPerforming: 'qr_1',
    scansByType: {
      card: 1245,
      url: 345,
      text: 123,
      email: 67,
      phone: 54,
      sms: 0,
      wifi: 0,
      vcard: 0,
      location: 0,
      event: 0,
    },
    scansByLocation: [
      { country: 'السعودية', count: 1134 },
      { country: 'الإمارات', count: 345 },
      { country: 'الكويت', count: 234 },
    ],
    scansByDevice: [
      { device: 'mobile', count: 1456 },
      { device: 'desktop', count: 378 },
    ],
    recentActivity: [],
  };

  return { success: true, data: mockGlobalAnalytics };
};

const mockTrackQRScanAPI = async (qrId: string, scanData: Partial<QRScanHistory>): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 300));
  return { success: true, data: undefined };
};

const mockTrackQRGenerationAPI = async (qrId: string): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 200));
  return { success: true, data: undefined };
};

const mockExportQRAPI = async (qrId: string, options: QRGenerationOptions): Promise<ApiResponse<{ downloadUrl: string }>> => {
  await new Promise(resolve => setTimeout(resolve, 1500));
  return {
    success: true,
    data: { downloadUrl: `https://api.mazyone.com/export/qr-${qrId}.${options.format}` },
  };
};

const mockExportHistoryAPI = async (history: QRScanHistory[], format: string): Promise<ApiResponse<{ downloadUrl: string }>> => {
  await new Promise(resolve => setTimeout(resolve, 1200));
  return {
    success: true,
    data: { downloadUrl: `https://api.mazyone.com/export/qr-history.${format}` },
  };
};

const mockExportSettingsAPI = async (settingsJson: string): Promise<ApiResponse<{ downloadUrl: string }>> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  return {
    success: true,
    data: { downloadUrl: 'https://api.mazyone.com/export/qr-settings.json' },
  };
};
