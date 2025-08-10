import { StateCreator } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  User,
  LoginCredentials,
  RegisterData,
  ApiResponse,
  UserSettings,
  NotificationSettings,
  PrivacySettings,
  UserPreferences,
} from '../../types';

// Storage Keys
const STORAGE_KEYS = {
  USER: 'user_data',
  TOKEN: 'auth_token',
  REFRESH_TOKEN: 'refresh_token',
  SETTINGS: 'user_settings',
  REMEMBER_ME: 'remember_me',
  BIOMETRIC_ENABLED: 'biometric_enabled',
  LAST_LOGIN: 'last_login',
} as const;

// Auth State Interface
export interface AuthState {
  // User Data
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialized: boolean;

  // Tokens
  token: string | null;
  refreshToken: string | null;
  tokenExpiry: string | null;

  // Login State
  isLoggingIn: boolean;
  isRegistering: boolean;
  isResettingPassword: boolean;
  isVerifyingEmail: boolean;
  isUpdatingProfile: boolean;

  // Security
  biometricEnabled: boolean;
  rememberMe: boolean;
  lastLoginTime: string | null;
  failedLoginAttempts: number;
  isAccountLocked: boolean;
  lockoutExpiry: string | null;

  // Session Management
  sessionExpiry: string | null;
  autoLogoutTimer: NodeJS.Timeout | null;

  // Error Handling
  error: string | null;
  loginError: string | null;
  registerError: string | null;

  // Settings
  settings: UserSettings | null;
}

// Auth Actions Interface
export interface AuthActions {
  // Authentication
  login: (credentials: LoginCredentials) => Promise<boolean>;
  register: (data: RegisterData) => Promise<boolean>;
  logout: (showMessage?: boolean) => Promise<void>;
  refreshAuthToken: () => Promise<boolean>;

  // Profile Management
  updateProfile: (data: Partial<User>) => Promise<boolean>;
  updateSettings: (settings: Partial<UserSettings>) => Promise<boolean>;
  updatePassword: (currentPassword: string, newPassword: string) => Promise<boolean>;
  deleteAccount: (password: string) => Promise<boolean>;

  // Email & Verification
  verifyEmail: (token: string) => Promise<boolean>;
  resendVerificationEmail: () => Promise<boolean>;
  resetPassword: (email: string) => Promise<boolean>;
  confirmPasswordReset: (token: string, newPassword: string) => Promise<boolean>;

  // Security
  enableBiometric: () => Promise<boolean>;
  disableBiometric: () => Promise<boolean>;
  authenticateWithBiometric: () => Promise<boolean>;

  // Session Management
  checkAuthStatus: () => Promise<boolean>;
  extendSession: () => Promise<boolean>;
  setupAutoLogout: (minutes: number) => void;
  clearAutoLogout: () => void;

  // Storage Management
  loadStoredAuth: () => Promise<boolean>;
  clearStoredAuth: () => Promise<void>;

  // Utilities
  clearError: () => void;
  clearLoginError: () => void;
  clearRegisterError: () => void;
  setUser: (user: User) => void;
  setLoading: (loading: boolean) => void;
}

// Combined Auth Slice Type
export type AuthSlice = AuthState & AuthActions;

// Default Settings
const defaultSettings: UserSettings = {
  language: 'ar',
  theme: 'light',
  notifications: {
    email: true,
    push: true,
    sms: false,
    marketing: false,
    analytics: true,
    referrals: true,
  },
  privacy: {
    profileVisibility: 'public',
    showEmail: false,
    showPhone: false,
    showAddress: false,
    allowContactRequests: true,
  },
  preferences: {
    defaultCardTemplate: 'modern',
    autoSaveCards: true,
    highQualityImages: true,
    analyticsTracking: true,
  },
};

// Create Auth Slice
export const createAuthSlice: StateCreator<
  AuthSlice,
  [],
  [],
  AuthSlice
> = (set, get) => ({
  // Initial State
  user: null,
  isAuthenticated: false,
  isLoading: false,
  isInitialized: false,

  token: null,
  refreshToken: null,
  tokenExpiry: null,

  isLoggingIn: false,
  isRegistering: false,
  isResettingPassword: false,
  isVerifyingEmail: false,
  isUpdatingProfile: false,

  biometricEnabled: false,
  rememberMe: false,
  lastLoginTime: null,
  failedLoginAttempts: 0,
  isAccountLocked: false,
  lockoutExpiry: null,

  sessionExpiry: null,
  autoLogoutTimer: null,

  error: null,
  loginError: null,
  registerError: null,

  settings: defaultSettings,

  // Authentication Methods
  login: async (credentials: LoginCredentials) => {
    try {
      set({ isLoggingIn: true, loginError: null, error: null });

      // Check if account is locked
      const { isAccountLocked, lockoutExpiry } = get();
      if (isAccountLocked && lockoutExpiry && new Date(lockoutExpiry) > new Date()) {
        const remainingTime = Math.ceil((new Date(lockoutExpiry).getTime() - new Date().getTime()) / 60000);
        throw new Error(`الحساب مقفل. المحاولة مرة أخرى خلال ${remainingTime} دقيقة`);
      }

      // Simulate API call
      const response = await mockLoginAPI(credentials);

      if (response.success && response.data) {
        const { user, token, refreshToken, tokenExpiry } = response.data;

        // Update state
        set({
          user,
          token,
          refreshToken,
          tokenExpiry,
          isAuthenticated: true,
          failedLoginAttempts: 0,
          isAccountLocked: false,
          lockoutExpiry: null,
          lastLoginTime: new Date().toISOString(),
          rememberMe: credentials.rememberMe || false,
        });

        // Store in AsyncStorage
        await AsyncStorage.multiSet([
          [STORAGE_KEYS.USER, JSON.stringify(user)],
          [STORAGE_KEYS.TOKEN, token],
          [STORAGE_KEYS.REFRESH_TOKEN, refreshToken],
          [STORAGE_KEYS.REMEMBER_ME, JSON.stringify(credentials.rememberMe || false)],
          [STORAGE_KEYS.LAST_LOGIN, new Date().toISOString()],
        ]);

        // Setup auto logout if needed
        if (tokenExpiry) {
          const expiryTime = new Date(tokenExpiry).getTime() - new Date().getTime();
          get().setupAutoLogout(expiryTime / 60000); // Convert to minutes
        }

        set({ isLoggingIn: false });
        return true;
      } else {
        throw new Error(response.error || 'فشل في تسجيل الدخول');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'حدث خطأ غير متوقع';

      // Handle failed attempts
      const attempts = get().failedLoginAttempts + 1;
      const shouldLock = attempts >= 5;

      set({
        loginError: errorMessage,
        error: errorMessage,
        isLoggingIn: false,
        failedLoginAttempts: attempts,
        isAccountLocked: shouldLock,
        lockoutExpiry: shouldLock ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null,
      });

      return false;
    }
  },

  register: async (data: RegisterData) => {
    try {
      set({ isRegistering: true, registerError: null, error: null });

      // Validate data
      if (data.password !== data.confirmPassword) {
        throw new Error('كلمات المرور غير متطابقة');
      }

      // Simulate API call
      const response = await mockRegisterAPI(data);

      if (response.success && response.data) {
        const { user, token, refreshToken } = response.data;

        set({
          user,
          token,
          refreshToken,
          isAuthenticated: true,
          settings: { ...defaultSettings },
          lastLoginTime: new Date().toISOString(),
        });

        // Store in AsyncStorage
        await AsyncStorage.multiSet([
          [STORAGE_KEYS.USER, JSON.stringify(user)],
          [STORAGE_KEYS.TOKEN, token],
          [STORAGE_KEYS.REFRESH_TOKEN, refreshToken],
          [STORAGE_KEYS.SETTINGS, JSON.stringify(defaultSettings)],
          [STORAGE_KEYS.LAST_LOGIN, new Date().toISOString()],
        ]);

        set({ isRegistering: false });
        return true;
      } else {
        throw new Error(response.error || 'فشل في إنشاء الحساب');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'حدث خطأ غير متوقع';
      set({
        registerError: errorMessage,
        error: errorMessage,
        isRegistering: false,
      });
      return false;
    }
  },

  logout: async (showMessage = true) => {
    try {
      set({ isLoading: true });

      // Clear auto logout timer
      const { autoLogoutTimer } = get();
      if (autoLogoutTimer) {
        clearTimeout(autoLogoutTimer);
      }

      // Call logout API if needed
      const { token } = get();
      if (token) {
        await mockLogoutAPI(token);
      }

      // Clear state
      set({
        user: null,
        token: null,
        refreshToken: null,
        tokenExpiry: null,
        isAuthenticated: false,
        isLoading: false,
        sessionExpiry: null,
        autoLogoutTimer: null,
        error: null,
        loginError: null,
        failedLoginAttempts: 0,
        isAccountLocked: false,
        lockoutExpiry: null,
      });

      // Clear storage
      await get().clearStoredAuth();

      if (showMessage) {
        // Show logout message (you can implement toast here)
        console.log('تم تسجيل الخروج بنجاح');
      }
    } catch (error) {
      console.error('Logout error:', error);
      // Force logout even if API fails
      set({
        user: null,
        token: null,
        refreshToken: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  },

  refreshAuthToken: async () => {
    try {
      const { refreshToken } = get();
      if (!refreshToken) {
        throw new Error('لا يوجد refresh token');
      }

      const response = await mockRefreshTokenAPI(refreshToken);

      if (response.success && response.data) {
        const { token, refreshToken: newRefreshToken, tokenExpiry } = response.data;

        set({
          token,
          refreshToken: newRefreshToken,
          tokenExpiry,
        });

        await AsyncStorage.multiSet([
          [STORAGE_KEYS.TOKEN, token],
          [STORAGE_KEYS.REFRESH_TOKEN, newRefreshToken],
        ]);

        return true;
      } else {
        throw new Error('فشل في تحديث الرمز المميز');
      }
    } catch (error) {
      console.error('Token refresh error:', error);
      // Force logout on refresh failure
      await get().logout(false);
      return false;
    }
  },

  updateProfile: async (data: Partial<User>) => {
    try {
      set({ isUpdatingProfile: true, error: null });

      const { user, token } = get();
      if (!user || !token) {
        throw new Error('المستخدم غير مسجل الدخول');
      }

      const response = await mockUpdateProfileAPI(data, token);

      if (response.success && response.data) {
        const updatedUser = { ...user, ...response.data };

        set({
          user: updatedUser,
          isUpdatingProfile: false,
        });

        await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(updatedUser));
        return true;
      } else {
        throw new Error(response.error || 'فشل في تحديث الملف الشخصي');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'حدث خطأ غير متوقع';
      set({
        error: errorMessage,
        isUpdatingProfile: false,
      });
      return false;
    }
  },

  updateSettings: async (newSettings: Partial<UserSettings>) => {
    try {
      const { settings, token } = get();
      if (!settings || !token) {
        throw new Error('المستخدم غير مسجل الدخول');
      }

      const updatedSettings = { ...settings, ...newSettings };

      const response = await mockUpdateSettingsAPI(updatedSettings, token);

      if (response.success) {
        set({ settings: updatedSettings });
        await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(updatedSettings));
        return true;
      } else {
        throw new Error('فشل في تحديث الإعدادات');
      }
    } catch (error) {
      console.error('Settings update error:', error);
      return false;
    }
  },

  updatePassword: async (currentPassword: string, newPassword: string) => {
    try {
      set({ isLoading: true, error: null });

      const { token } = get();
      if (!token) {
        throw new Error('المستخدم غير مسجل الدخول');
      }

      const response = await mockUpdatePasswordAPI(currentPassword, newPassword, token);

      if (response.success) {
        set({ isLoading: false });
        return true;
      } else {
        throw new Error(response.error || 'فشل في تحديث كلمة المرور');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'حدث خطأ غير متوقع';
      set({
        error: errorMessage,
        isLoading: false,
      });
      return false;
    }
  },

  deleteAccount: async (password: string) => {
    try {
      set({ isLoading: true, error: null });

      const { token } = get();
      if (!token) {
        throw new Error('المستخدم غير مسجل الدخول');
      }

      const response = await mockDeleteAccountAPI(password, token);

      if (response.success) {
        await get().logout(false);
        return true;
      } else {
        throw new Error(response.error || 'فشل في حذف الحساب');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'حدث خطأ غير متوقع';
      set({
        error: errorMessage,
        isLoading: false,
      });
      return false;
    }
  },

  verifyEmail: async (token: string) => {
    try {
      set({ isVerifyingEmail: true, error: null });

      const response = await mockVerifyEmailAPI(token);

      if (response.success) {
        const { user } = get();
        if (user) {
          const updatedUser = { ...user, isEmailVerified: true };
          set({
            user: updatedUser,
            isVerifyingEmail: false,
          });
          await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(updatedUser));
        }
        return true;
      } else {
        throw new Error(response.error || 'فشل في تأكيد البريد الإلكتروني');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'حدث خطأ غير متوقع';
      set({
        error: errorMessage,
        isVerifyingEmail: false,
      });
      return false;
    }
  },

  resendVerificationEmail: async () => {
    try {
      const { user, token } = get();
      if (!user || !token) {
        throw new Error('المستخدم غير مسجل الدخول');
      }

      const response = await mockResendVerificationAPI(user.email, token);
      return response.success;
    } catch (error) {
      console.error('Resend verification error:', error);
      return false;
    }
  },

  resetPassword: async (email: string) => {
    try {
      set({ isResettingPassword: true, error: null });

      const response = await mockResetPasswordAPI(email);

      set({ isResettingPassword: false });

      if (response.success) {
        return true;
      } else {
        throw new Error(response.error || 'فشل في إرسال رابط إعادة تعيين كلمة المرور');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'حدث خطأ غير متوقع';
      set({
        error: errorMessage,
        isResettingPassword: false,
      });
      return false;
    }
  },

  confirmPasswordReset: async (token: string, newPassword: string) => {
    try {
      set({ isLoading: true, error: null });

      const response = await mockConfirmPasswordResetAPI(token, newPassword);

      set({ isLoading: false });

      if (response.success) {
        return true;
      } else {
        throw new Error(response.error || 'فشل في إعادة تعيين كلمة المرور');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'حدث خطأ غير متوقع';
      set({
        error: errorMessage,
        isLoading: false,
      });
      return false;
    }
  },

  enableBiometric: async () => {
    try {
      // Check biometric availability (implement with react-native-biometrics)
      const available = await checkBiometricAvailability();

      if (available) {
        set({ biometricEnabled: true });
        await AsyncStorage.setItem(STORAGE_KEYS.BIOMETRIC_ENABLED, 'true');
        return true;
      } else {
        throw new Error('البصمة غير متاحة على هذا الجهاز');
      }
    } catch (error) {
      console.error('Enable biometric error:', error);
      return false;
    }
  },

  disableBiometric: async () => {
    try {
      set({ biometricEnabled: false });
      await AsyncStorage.setItem(STORAGE_KEYS.BIOMETRIC_ENABLED, 'false');
      return true;
    } catch (error) {
      console.error('Disable biometric error:', error);
      return false;
    }
  },

  authenticateWithBiometric: async () => {
    try {
      const { biometricEnabled } = get();
      if (!biometricEnabled) {
        throw new Error('البصمة غير مفعلة');
      }

      // Implement biometric authentication
      const success = await authenticateWithBiometrics();
      return success;
    } catch (error) {
      console.error('Biometric auth error:', error);
      return false;
    }
  },

  checkAuthStatus: async () => {
    try {
      const { token, tokenExpiry } = get();

      if (!token) {
        return false;
      }

      // Check if token is expired
      if (tokenExpiry && new Date(tokenExpiry) <= new Date()) {
        const refreshed = await get().refreshAuthToken();
        return refreshed;
      }

      // Verify token with server
      const response = await mockVerifyTokenAPI(token);

      if (response.success) {
        return true;
      } else {
        await get().logout(false);
        return false;
      }
    } catch (error) {
      console.error('Check auth status error:', error);
      return false;
    }
  },

  extendSession: async () => {
    try {
      const { token } = get();
      if (!token) {
        return false;
      }

      const response = await mockExtendSessionAPI(token);

      if (response.success && response.data) {
        set({
          sessionExpiry: response.data.sessionExpiry,
        });
        return true;
      }

      return false;
    } catch (error) {
      console.error('Extend session error:', error);
      return false;
    }
  },

  setupAutoLogout: (minutes: number) => {
    const { autoLogoutTimer } = get();

    // Clear existing timer
    if (autoLogoutTimer) {
      clearTimeout(autoLogoutTimer);
    }

    // Setup new timer
    const timer = setTimeout(() => {
      get().logout(true);
    }, minutes * 60 * 1000);

    set({ autoLogoutTimer: timer });
  },

  clearAutoLogout: () => {
    const { autoLogoutTimer } = get();
    if (autoLogoutTimer) {
      clearTimeout(autoLogoutTimer);
      set({ autoLogoutTimer: null });
    }
  },

  loadStoredAuth: async () => {
    try {
      set({ isLoading: true });

      const stored = await AsyncStorage.multiGet([
        STORAGE_KEYS.USER,
        STORAGE_KEYS.TOKEN,
        STORAGE_KEYS.REFRESH_TOKEN,
        STORAGE_KEYS.SETTINGS,
        STORAGE_KEYS.REMEMBER_ME,
        STORAGE_KEYS.BIOMETRIC_ENABLED,
        STORAGE_KEYS.LAST_LOGIN,
      ]);

      const [
        [, userData],
        [, token],
        [, refreshToken],
        [, settingsData],
        [, rememberMeData],
        [, biometricData],
        [, lastLoginData],
      ] = stored;

      if (userData && token) {
        const user = JSON.parse(userData);
        const settings = settingsData ? JSON.parse(settingsData) : defaultSettings;
        const rememberMe = rememberMeData ? JSON.parse(rememberMeData) : false;
        const biometricEnabled = biometricData === 'true';

        set({
          user,
          token,
          refreshToken,
          settings,
          rememberMe,
          biometricEnabled,
          lastLoginTime: lastLoginData,
          isAuthenticated: true,
          isInitialized: true,
          isLoading: false,
        });

        // Verify token is still valid
        const isValid = await get().checkAuthStatus();
        return isValid;
      } else {
        set({
          isInitialized: true,
          isLoading: false,
        });
        return false;
      }
    } catch (error) {
      console.error('Load stored auth error:', error);
      set({
        isInitialized: true,
        isLoading: false,
      });
      return false;
    }
  },

  clearStoredAuth: async () => {
    try {
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.USER,
        STORAGE_KEYS.TOKEN,
        STORAGE_KEYS.REFRESH_TOKEN,
        STORAGE_KEYS.SETTINGS,
        STORAGE_KEYS.REMEMBER_ME,
        STORAGE_KEYS.LAST_LOGIN,
      ]);
    } catch (error) {
      console.error('Clear stored auth error:', error);
    }
  },

  // Utility methods
  clearError: () => set({ error: null }),
  clearLoginError: () => set({ loginError: null }),
  clearRegisterError: () => set({ registerError: null }),
  setUser: (user: User) => set({ user }),
  setLoading: (loading: boolean) => set({ isLoading: loading }),
});

// Mock API Functions (replace with real API calls)
const mockLoginAPI = async (credentials: LoginCredentials): Promise<ApiResponse<any>> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1500));

  // Mock validation
  if (credentials.email === 'test@mazyone.com' && credentials.password === '123456') {
    return {
      success: true,
      data: {
        user: {
          id: '1',
          name: 'أحمد محمد',
          email: credentials.email,
          phone: '+966501234567',
          avatar: null,
          bio: 'مطور تطبيقات محمول',
          company: 'مزيون',
          position: 'Senior Developer',
          website: 'https://mazyone.com',
          subscriptionPlan: 'pro',
          isEmailVerified: true,
          isPhoneVerified: true,
          settings: defaultSettings,
          stats: {
            totalCards: 5,
            totalViews: 1250,
            totalContacts: 38,
            totalQRScans: 89,
            totalReferrals: 12,
            joinDate: '2024-01-15',
          },
          referralCode: 'AHMED123',
          createdAt: '2024-01-15T10:00:00Z',
          updatedAt: new Date().toISOString(),
        },
        token: 'mock_jwt_token_' + Date.now(),
        refreshToken: 'mock_refresh_token_' + Date.now(),
        tokenExpiry: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
      },
    };
  } else {
    return {
      success: false,
      error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
    };
  }
};

const mockRegisterAPI = async (data: RegisterData): Promise<ApiResponse<any>> => {
  await new Promise(resolve => setTimeout(resolve, 2000));

  return {
    success: true,
    data: {
      user: {
        id: Date.now().toString(),
        name: data.name,
        email: data.email,
        phone: data.phone,
        avatar: null,
        subscriptionPlan: 'free',
        isEmailVerified: false,
        isPhoneVerified: false,
        settings: defaultSettings,
        stats: {
          totalCards: 0,
          totalViews: 0,
          totalContacts: 0,
          totalQRScans: 0,
          totalReferrals: 0,
          joinDate: new Date().toISOString(),
        },
        referralCode: generateReferralCode(),
        referredBy: data.referralCode,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      token: 'mock_jwt_token_' + Date.now(),
      refreshToken: 'mock_refresh_token_' + Date.now(),
    },
  };
};

const mockLogoutAPI = async (token: string): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  return { success: true, data: undefined };
};

const mockRefreshTokenAPI = async (refreshToken: string): Promise<ApiResponse<any>> => {
  await new Promise(resolve => setTimeout(resolve, 1000));

  return {
    success: true,
    data: {
      token: 'mock_jwt_token_refreshed_' + Date.now(),
      refreshToken: 'mock_refresh_token_refreshed_' + Date.now(),
      tokenExpiry: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    },
  };
};

const mockUpdateProfileAPI = async (data: Partial<User>, token: string): Promise<ApiResponse<Partial<User>>> => {
  await new Promise(resolve => setTimeout(resolve, 1000));

  return {
    success: true,
    data: {
      ...data,
      updatedAt: new Date().toISOString(),
    },
  };
};

const mockUpdateSettingsAPI = async (settings: UserSettings, token: string): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  return { success: true, data: undefined };
};

const mockUpdatePasswordAPI = async (currentPassword: string, newPassword: string, token: string): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 1000));

  if (currentPassword === '123456') {
    return { success: true, data: undefined };
  } else {
    return { success: false, error: 'كلمة المرور الحالية غير صحيحة' };
  }
};

const mockDeleteAccountAPI = async (password: string, token: string): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 1500));

  if (password === '123456') {
    return { success: true, data: undefined };
  } else {
    return { success: false, error: 'كلمة المرور غير صحيحة' };
  }
};

const mockVerifyEmailAPI = async (token: string): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  return { success: true, data: undefined };
};

const mockResendVerificationAPI = async (email: string, token: string): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  return { success: true, data: undefined };
};

const mockResetPasswordAPI = async (email: string): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  return { success: true, data: undefined };
};

const mockConfirmPasswordResetAPI = async (token: string, newPassword: string): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  return { success: true, data: undefined };
};

const mockVerifyTokenAPI = async (token: string): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 300));
  return { success: true, data: undefined };
};

const mockExtendSessionAPI = async (token: string): Promise<ApiResponse<any>> => {
  await new Promise(resolve => setTimeout(resolve, 500));

  return {
    success: true,
    data: {
      sessionExpiry: new Date(Date.now() + 60 * 60 * 1000).toISOString(), // 1 hour
    },
  };
};

// Utility Functions
const generateReferralCode = (): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

const checkBiometricAvailability = async (): Promise<boolean> => {
  // Implement with react-native-biometrics
  // return ReactNativeBiometrics.isSensorAvailable();
  return true; // Mock
};

const authenticateWithBiometrics = async (): Promise<boolean> => {
  // Implement with react-native-biometrics
  // const { success } = await ReactNativeBiometrics.simplePrompt({
  //   promptMessage: 'تأكيد الهوية',
  //   cancelButtonText: 'إلغاء'
  // });
  // return success;
  return true; // Mock
};
