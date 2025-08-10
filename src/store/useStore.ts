import { create } from 'zustand';
import { devtools, persist, subscribeWithSelector } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo'; // Corrected import
import {
  AuthSlice,
  createAuthSlice,
  CardsSlice,
  createCardsSlice,
  ContactsSlice,
  createContactsSlice,
  QRSlice,
  createQRSlice,
} from './slices';

// Main Store Interface
export interface AppStore extends AuthSlice, CardsSlice, ContactsSlice, QRSlice {
  // Global App State
  isOnline: boolean;
  isInitialized: boolean;
  isHydrated: boolean;
  lastSyncTime: string | null;

  // UI State
  theme: 'light' | 'dark' | 'auto';
  language: 'ar' | 'en';
  notifications: AppNotification[];
  activeScreen: string;
  navigationState: any;

  // Sync State
  isSyncing: boolean;
  syncProgress: number;
  syncErrors: string[];
  autoSyncEnabled: boolean;
  lastSyncAttempt: string | null;

  // Performance Monitoring
  performanceMetrics: {
    loadTime: number;
    memoryUsage: number;
    networkRequests: number;
    errors: number;
  };

  // Global Actions
  initializeApp: () => Promise<boolean>;
  setTheme: (theme: 'light' | 'dark' | 'auto') => void;
  setLanguage: (language: 'ar' | 'en') => void;
  addNotification: (notification: Omit<AppNotification, 'id' | 'timestamp'>) => void;
  removeNotification: (id: string) => void;
  clearNotifications: () => void;
  setActiveScreen: (screen: string) => void;
  setNavigationState: (state: any) => void;

  // Sync Actions
  syncAllData: () => Promise<boolean>;
  enableAutoSync: () => void;
  disableAutoSync: () => void;
  checkConnectivity: () => Promise<boolean>;
  handleOfflineActions: () => Promise<void>;

  // Performance Actions
  trackPerformance: (metric: string, value: number) => void;
  getPerformanceReport: () => any;

  // Global Utilities
  reset: () => void;
  exportAllData: () => Promise<string | null>;
  importAllData: (data: string) => Promise<boolean>;
}

// App Notification Interface
interface AppNotification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  persistent?: boolean;
  actionUrl?: string;
  actionText?: string;
}

// Storage Configuration
const STORAGE_CONFIG = {
  name: 'mazyone-storage',
  version: 1,
  storage: {
    getItem: async (key: string) => {
      try {
        const value = await AsyncStorage.getItem(key);
        return value ? JSON.parse(value) : null;
      } catch (error) {
        console.error('Storage getItem error:', error);
        return null;
      }
    },
    setItem: async (key: string, value: any) => {
      try {
        await AsyncStorage.setItem(key, JSON.stringify(value));
      } catch (error) {
        console.error('Storage setItem error:', error);
      }
    },
    removeItem: async (key: string) => {
      try {
        await AsyncStorage.removeItem(key);
      } catch (error) {
        console.error('Storage removeItem error:', error);
      }
    },
  },
  partialize: (state: AppStore) => ({
    // Auth data
    user: state.user,
    token: state.token,
    refreshToken: state.refreshToken,
    settings: state.settings,
    rememberMe: state.rememberMe,
    biometricEnabled: state.biometricEnabled,

    // Cards data
    cards: state.cards,
    templates: state.templates,

    // Contacts data
    contacts: state.contacts,
    groups: state.groups,
    availableTags: state.availableTags,

    // QR data
    qrCodes: state.qrCodes,
    scanHistory: state.scanHistory,
    customTemplates: state.customTemplates,

    // App settings
    theme: state.theme,
    language: state.language,
    autoSyncEnabled: state.autoSyncEnabled,
    lastSyncTime: state.lastSyncTime,
  }),
  onRehydrateStorage: () => (state, error) => {
    if (error) {
      console.error('Rehydration error:', error);
    } else {
      console.log('Store rehydrated successfully');
      state?.set({ isHydrated: true });
    }
  },
};

// Create the main store
export const useStore = create<AppStore>()(
  devtools(
    persist(
      subscribeWithSelector(
        immer((set, get, api) => ({
          // Combine all slices
          ...createAuthSlice(set, get, api),
          ...createCardsSlice(set, get, api),
          ...createContactsSlice(set, get, api),
          ...createQRSlice(set, get, api),

          // Global App State
          isOnline: true,
          isInitialized: false,
          isHydrated: false,
          lastSyncTime: null,

          // UI State
          theme: 'light',
          language: 'ar',
          notifications: [],
          activeScreen: 'Home',
          navigationState: null,

          // Sync State
          isSyncing: false,
          syncProgress: 0,
          syncErrors: [],
          autoSyncEnabled: true,
          lastSyncAttempt: null,

          // Performance Monitoring
          performanceMetrics: {
            loadTime: 0,
            memoryUsage: 0,
            networkRequests: 0,
            errors: 0,
          },

          // Global Actions
          initializeApp: async () => {
            try {
              const startTime = performance.now();

              set((state) => {
                state.isLoading = true;
              });

              // Check network connectivity
              const isConnected = await get().checkConnectivity();

              // Initialize auth if token exists
              let authInitialized = false;
              if (get().token) {
                authInitialized = await get().loadStoredAuth();
              }

              // Load data from storage
              await Promise.all([
                get().loadCardsFromStorage(),
                get().loadContactsFromStorage(),
                get().loadQRFromStorage(),
              ]);

              // If online and authenticated, sync data
              if (isConnected && authInitialized) {
                // Background sync without blocking initialization
                get().syncAllData().catch(console.error);
              }

              const loadTime = performance.now() - startTime;

              set((state) => {
                state.isInitialized = true;
                state.isLoading = false;
                state.performanceMetrics.loadTime = loadTime;
              });

              // Track successful initialization
              get().trackPerformance('app_init', loadTime);

              return true;
            } catch (error) {
              console.error('App initialization error:', error);

              set((state) => {
                state.isLoading = false;
                state.performanceMetrics.errors += 1;
              });

              get().addNotification({
                type: 'error',
                title: 'خطأ في التهيئة',
                message: 'حدث خطأ أثناء تهيئة التطبيق. يرجى إعادة المحاولة.',
                persistent: true,
              });

              return false;
            }
          },

          setTheme: (theme: 'light' | 'dark' | 'auto') => {
            set((state) => {
              state.theme = theme;
            });
          },

          setLanguage: (language: 'ar' | 'en') => {
            set((state) => {
              state.language = language;
            });
          },

          addNotification: (notification: Omit<AppNotification, 'id' | 'timestamp'>) => {
            const newNotification: AppNotification = {
              id: `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
              timestamp: new Date().toISOString(),
              read: false,
              ...notification,
            };

            set((state) => {
              state.notifications.unshift(newNotification);

              // Keep only last 50 notifications
              if (state.notifications.length > 50) {
                state.notifications = state.notifications.slice(0, 50);
              }
            });
          },

          removeNotification: (id: string) => {
            set((state) => {
              state.notifications = state.notifications.filter(n => n.id !== id);
            });
          },

          clearNotifications: () => {
            set((state) => {
              state.notifications = [];
            });
          },

          setActiveScreen: (screen: string) => {
            set((state) => {
              state.activeScreen = screen;
            });
          },

          setNavigationState: (navigationState: any) => {
            set((state) => {
              state.navigationState = navigationState;
            });
          },

          // Sync Actions
          syncAllData: async () => {
            try {
              set((state) => {
                state.isSyncing = true;
                state.syncProgress = 0;
                state.syncErrors = [];
                state.lastSyncAttempt = new Date().toISOString();
              });

              const isConnected = await get().checkConnectivity();
              if (!isConnected) {
                throw new Error('لا يوجد اتصال بالإنترنت');
              }

              const { isAuthenticated } = get();
              if (!isAuthenticated) {
                throw new Error('المستخدم غير مسجل الدخول');
              }

              // Sync progress steps
              const totalSteps = 4;
              let currentStep = 0;

              const updateProgress = () => {
                currentStep++;
                set((state) => {
                  state.syncProgress = Math.round((currentStep / totalSteps) * 100);
                });
              };

              // Sync auth data
              try {
                await get().checkAuthStatus();
                updateProgress();
              } catch (error) {
                get().syncErrors.push('خطأ في مزامنة بيانات المصادقة');
              }

              // Sync cards
              try {
                await get().loadUserCards(true);
                updateProgress();
              } catch (error) {
                get().syncErrors.push('خطأ في مزامنة البطاقات');
              }

              // Sync contacts
              try {
                await get().loadUserContacts(true);
                updateProgress();
              } catch (error) {
                get().syncErrors.push('خطأ في مزامنة جهات الاتصال');
              }

              // Sync QR codes
              try {
                await get().loadUserQRCodes(true);
                updateProgress();
              } catch (error) {
                get().syncErrors.push('خطأ في مزامنة رموز QR');
              }

              const hasErrors = get().syncErrors.length > 0;

              set((state) => {
                state.isSyncing = false;
                state.syncProgress = 100;
                state.lastSyncTime = new Date().toISOString();
              });

              if (hasErrors) {
                get().addNotification({
                  type: 'warning',
                  title: 'مزامنة جزئية',
                  message: `تمت المزامنة مع ${get().syncErrors.length} أخطاء`,
                });
              } else {
                get().addNotification({
                  type: 'success',
                  title: 'تمت المزامنة بنجاح',
                  message: 'تم تحديث جميع البيانات',
                });
              }

              return !hasErrors;
            } catch (error) {
              const errorMessage = error instanceof Error ? error.message : 'حدث خطأ غير متوقع';

              set((state) => {
                state.isSyncing = false;
                state.syncProgress = 0;
                state.syncErrors = [errorMessage];
              });

              get().addNotification({
                type: 'error',
                title: 'فشل في المزامنة',
                message: errorMessage,
              });

              return false;
            }
          },

          enableAutoSync: () => {
            set((state) => {
              state.autoSyncEnabled = true;
            });
          },

          disableAutoSync: () => {
            set((state) => {
              state.autoSyncEnabled = false;
            });
          },

          checkConnectivity: async () => {
            try {
              const netInfo = await NetInfo.fetch();
              const isConnected = netInfo.isConnected && netInfo.isInternetReachable;

              set((state) => {
                state.isOnline = isConnected ?? false;
              });

              return isConnected ?? false;
            } catch (error) {
              console.error('Connectivity check error:', error);
              set((state) => {
                state.isOnline = false;
              });
              return false;
            }
          },

          handleOfflineActions: async () => {
            // Handle actions that were queued while offline
            const isConnected = await get().checkConnectivity();
            if (isConnected && get().autoSyncEnabled) {
              await get().syncAllData();
            }
          },

          // Performance Actions
          trackPerformance: (metric: string, value: number) => {
            set((state) => {
              switch (metric) {
                case 'network_request':
                  state.performanceMetrics.networkRequests += 1;
                  break;
                case 'error':
                  state.performanceMetrics.errors += 1;
                  break;
                case 'memory_usage':
                  state.performanceMetrics.memoryUsage = value;
                  break;
                default:
                  // Custom metrics can be added here
                  break;
              }
            });
          },

          getPerformanceReport: () => {
            const { performanceMetrics } = get();
            return {
              ...performanceMetrics,
              timestamp: new Date().toISOString(),
              uptime: Date.now() - (performance?.now() || 0),
            };
          },

          // Global Utilities
          reset: () => {
            // Clear all data and reset to initial state
            set(() => ({
              // Reset auth
              user: null,
              isAuthenticated: false,
              token: null,
              refreshToken: null,

              // Reset cards
              cards: [],
              selectedCard: null,
              templates: [],

              // Reset contacts
              contacts: [],
              selectedContact: null,
              groups: [],

              // Reset QR
              qrCodes: [],
              selectedQR: null,
              scanHistory: [],

              // Reset app state
              notifications: [],
              isOnline: true,
              lastSyncTime: null,

              // Keep theme and language preferences
            }));

            // Clear storage
            AsyncStorage.clear().catch(console.error);
          },

          exportAllData: async () => {
            try {
              const state = get();
              const exportData = {
                version: '1.0',
                timestamp: new Date().toISOString(),
                data: {
                  cards: state.cards,
                  contacts: state.contacts,
                  qrCodes: state.qrCodes,
                  groups: state.groups,
                  scanHistory: state.scanHistory,
                  settings: state.settings,
                },
              };

              return JSON.stringify(exportData, null, 2);
            } catch (error) {
              console.error('Export data error:', error);
              return null;
            }
          },

          importAllData: async (data: string) => {
            try {
              const importData = JSON.parse(data);

              if (!importData.version || !importData.data) {
                throw new Error('صيغة البيانات غير صحيحة');
              }

              const { data: importedData } = importData;

              set((state) => {
                if (importedData.cards) {
                  state.cards = [...state.cards, ...importedData.cards];
                }
                if (importedData.contacts) {
                  state.contacts = [...state.contacts, ...importedData.contacts];
                }
                if (importedData.qrCodes) {
                  state.qrCodes = [...state.qrCodes, ...importedData.qrCodes];
                }
                if (importedData.groups) {
                  state.groups = [...state.groups, ...importedData.groups];
                }
                if (importedData.scanHistory) {
                  state.scanHistory = [...state.scanHistory, ...importedData.scanHistory];
                }
              });

              // Save to storage
              await Promise.all([
                get().syncCardsToStorage(),
                get().syncContactsToStorage(),
                get().syncQRToStorage(),
              ]);

              get().addNotification({
                type: 'success',
                title: 'تم الاستيراد بنجاح',
                message: 'تم استيراد البيانات بنجاح',
              });

              return true;
            } catch (error) {
              const errorMessage = error instanceof Error ? error.message : 'حدث خطأ في الاستيراد';

              get().addNotification({
                type: 'error',
                title: 'فشل في الاستيراد',
                message: errorMessage,
              });

              return false;
            }
          },
        }))
      ),
      STORAGE_CONFIG
    ),
    {
      name: 'mazyone-store',
      enabled: __DEV__, // Enable devtools only in development
    }
  )
);

// Selectors for optimized re-renders
export const useAuth = () => useStore((state) => ({
  user: state.user,
  isAuthenticated: state.isAuthenticated,
  isLoading: state.isLoading,
  login: state.login,
  logout: state.logout,
  register: state.register,
  updateProfile: state.updateProfile,
}));

export const useCards = () => useStore((state) => ({
  cards: state.cards,
  selectedCard: state.selectedCard,
  isCreating: state.isCreating,
  isUpdating: state.isUpdating,
  createCard: state.createCard,
  updateCard: state.updateCard,
  deleteCard: state.deleteCard,
  setSelectedCard: state.setSelectedCard,
}));

export const useContacts = () => useStore((state) => ({
  contacts: state.contacts,
  selectedContact: state.selectedContact,
  groups: state.groups,
  isCreating: state.isCreating,
  createContact: state.createContact,
  updateContact: state.updateContact,
  deleteContact: state.deleteContact,
  setSelectedContact: state.setSelectedContact,
}));

export const useQR = () => useStore((state) => ({
  qrCodes: state.qrCodes,
  selectedQR: state.selectedQR,
  scanHistory: state.scanHistory,
  isGenerating: state.isGenerating,
  isScanning: state.isScanning,
  createQRCode: state.createQRCode,
  scanQRCode: state.scanQRCode,
  generateQR: state.generateQR,
  setSelectedQR: state.setSelectedQR,
}));

export const useUI = () => useStore((state) => ({
  theme: state.theme,
  language: state.language,
  notifications: state.notifications,
  activeScreen: state.activeScreen,
  isOnline: state.isOnline,
  setTheme: state.setTheme,
  setLanguage: state.setLanguage,
  addNotification: state.addNotification,
  removeNotification: state.removeNotification,
  setActiveScreen: state.setActiveScreen,
}));

export const useSync = () => useStore((state) => ({
  isSyncing: state.isSyncing,
  syncProgress: state.syncProgress,
  lastSyncTime: state.lastSyncTime,
  autoSyncEnabled: state.autoSyncEnabled,
  syncAllData: state.syncAllData,
  enableAutoSync: state.enableAutoSync,
  disableAutoSync: state.disableAutoSync,
  checkConnectivity: state.checkConnectivity,
}));

// Network connectivity listener
NetInfo.addEventListener((state) => {
  const isConnected = state.isConnected && state.isInternetReachable;

  useStore.getState().set((storeState) => {
    const wasOffline = !storeState.isOnline;
    storeState.isOnline = isConnected ?? false;

    // If we just came back online, handle offline actions
    if (wasOffline && isConnected) {
      useStore.getState().handleOfflineActions();
    }

    // Show connectivity notifications
    if (isConnected && wasOffline) {
      useStore.getState().addNotification({
        type: 'success',
        title: 'تم الاتصال',
        message: 'تم استعادة الاتصال بالإنترنت',
      });
    } else if (!isConnected && !wasOffline) {
      useStore.getState().addNotification({
        type: 'warning',
        title: 'لا يوجد اتصال',
        message: 'تم فقدان الاتصال بالإنترنت',
        persistent: true,
      });
    }
  });
});

// Auto-sync subscription
useStore.subscribe(
  (state) => state.autoSyncEnabled,
  (autoSyncEnabled) => {
    if (autoSyncEnabled) {
      // Set up periodic sync every 5 minutes
      const syncInterval = setInterval(() => {
        const state = useStore.getState();
        if (state.isOnline && state.isAuthenticated && !state.isSyncing) {
          state.syncAllData();
        }
      }, 5 * 60 * 1000); // 5 minutes

      return () => clearInterval(syncInterval);
    }
  }
);

// Performance monitoring
let performanceInterval: NodeJS.Timeout;

// Monitor memory usage periodically
if (__DEV__) {
  performanceInterval = setInterval(() => {
    if (global.gc) {
      global.gc();
      const memoryUsage = (performance as any).memory?.usedJSHeapSize || 0;
      useStore.getState().trackPerformance('memory_usage', memoryUsage);
    }
  }, 30000); // Every 30 seconds
}

// Cleanup on app close
export const cleanup = () => {
  if (performanceInterval) {
    clearInterval(performanceInterval);
  }
};

// Error boundary integration
export const handleGlobalError = (error: Error, errorInfo?: any) => {
  console.error('Global error:', error, errorInfo);

  useStore.getState().trackPerformance('error', 1);
  useStore.getState().addNotification({
    type: 'error',
    title: 'حدث خطأ غير متوقع',
    message: error.message || 'خطأ غير معروف',
    persistent: true,
  });
};

// Development utilities
if (__DEV__) {
  // @ts-ignore
  global.store = useStore;
  // @ts-ignore
  global.getState = useStore.getState;
  // @ts-ignore
  global.resetStore = useStore.getState().reset;
}

export default useStore;
