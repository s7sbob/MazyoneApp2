import AsyncStorage from '@react-native-async-storage/async-storage';

// Mock user data based on the provided credentials
const MOCK_USERS = [
  {
    id: '1',
    email: 'ahmed@example.com',
    password: 'password',
    name: 'أحمد محمد',
    phone: '+201234567890',
    avatar: null,
    isEmailVerified: true,
    createdAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
    profile: {
      company: 'شركة التكنولوجيا المتقدمة',
      position: 'مطور تطبيقات',
      website: 'https://example.com',
      bio: 'مطور تطبيقات محترف متخصص في React Native',
      location: 'القاهرة، مصر',
      linkedIn: 'https://linkedin.com/in/ahmed-example',
      twitter: '@ahmed_example',
    },
    settings: {
      language: 'ar',
      theme: 'light',
      notifications: {
        email: true,
        push: true,
        sms: false,
      },
      privacy: {
        profileVisible: true,
        contactInfoVisible: true,
        showOnlineStatus: true,
      },
    },
    subscription: {
      plan: 'premium',
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
    },
  },
];

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  phone?: string;
  acceptTerms: boolean;
}

export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  avatar?: string;
  isEmailVerified: boolean;
  createdAt: string;
  lastLoginAt: string;
  profile: {
    company?: string;
    position?: string;
    website?: string;
    bio?: string;
    location?: string;
    linkedIn?: string;
    twitter?: string;
  };
  settings: {
    language: string;
    theme: string;
    notifications: {
      email: boolean;
      push: boolean;
      sms: boolean;
    };
    privacy: {
      profileVisible: boolean;
      contactInfoVisible: boolean;
      showOnlineStatus: boolean;
    };
  };
  subscription: {
    plan: string;
    expiresAt: string;
  };
}

export interface AuthResponse {
  success: boolean;
  data?: {
    user: User;
    token: string;
    refreshToken: string;
  };
  message?: string;
  errors?: string[];
}

// Simulate network delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export class AuthService {
  private static readonly TOKEN_KEY = 'auth_token';
  private static readonly REFRESH_TOKEN_KEY = 'refresh_token';
  private static readonly USER_KEY = 'user_data';

  // Login function
  static async login(credentials: LoginCredentials): Promise<AuthResponse> {
    await delay(1500); // Simulate network delay

    const user = MOCK_USERS.find(
      u => u.email === credentials.email && u.password === credentials.password
    );

    if (!user) {
      return {
        success: false,
        message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
        errors: ['invalid_credentials'],
      };
    }

    // Generate mock tokens
    const token = `mock_token_${Date.now()}_${user.id}`;
    const refreshToken = `mock_refresh_${Date.now()}_${user.id}`;

    // Update last login
    user.lastLoginAt = new Date().toISOString();

    // Store tokens if remember me is enabled
    if (credentials.rememberMe) {
      await AsyncStorage.setItem(this.TOKEN_KEY, token);
      await AsyncStorage.setItem(this.REFRESH_TOKEN_KEY, refreshToken);
      await AsyncStorage.setItem(this.USER_KEY, JSON.stringify(user));
    }

    return {
      success: true,
      data: {
        user: { ...user, password: undefined } as User,
        token,
        refreshToken,
      },
    };
  }

  // Register function
  static async register(data: RegisterData): Promise<AuthResponse> {
    await delay(2000); // Simulate network delay

    // Check if user already exists
    const existingUser = MOCK_USERS.find(u => u.email === data.email);
    if (existingUser) {
      return {
        success: false,
        message: 'البريد الإلكتروني مستخدم بالفعل',
        errors: ['email_exists'],
      };
    }

    // Create new user
    const newUser = {
      id: `user_${Date.now()}`,
      email: data.email,
      password: data.password,
      name: data.name,
      phone: data.phone,
      avatar: null,
      isEmailVerified: false,
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
      profile: {
        company: '',
        position: '',
        website: '',
        bio: '',
        location: '',
        linkedIn: '',
        twitter: '',
      },
      settings: {
        language: 'ar',
        theme: 'light',
        notifications: {
          email: true,
          push: true,
          sms: false,
        },
        privacy: {
          profileVisible: true,
          contactInfoVisible: true,
          showOnlineStatus: true,
        },
      },
      subscription: {
        plan: 'free',
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      },
    };

    // Add to mock database
    MOCK_USERS.push(newUser);

    // Generate tokens
    const token = `mock_token_${Date.now()}_${newUser.id}`;
    const refreshToken = `mock_refresh_${Date.now()}_${newUser.id}`;

    return {
      success: true,
      data: {
        user: { ...newUser, password: undefined } as User,
        token,
        refreshToken,
      },
    };
  }

  // Forgot password function
  static async forgotPassword(email: string): Promise<AuthResponse> {
    await delay(1000);

    const user = MOCK_USERS.find(u => u.email === email);
    if (!user) {
      return {
        success: false,
        message: 'البريد الإلكتروني غير مسجل',
        errors: ['email_not_found'],
      };
    }

    return {
      success: true,
      message: 'تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني',
    };
  }

  // Reset password function
  static async resetPassword(token: string, newPassword: string): Promise<AuthResponse> {
    await delay(1000);

    // Mock token validation
    if (!token || token.length < 10) {
      return {
        success: false,
        message: 'رمز إعادة التعيين غير صالح',
        errors: ['invalid_token'],
      };
    }

    return {
      success: true,
      message: 'تم تغيير كلمة المرور بنجاح',
    };
  }

  // Verify email function
  static async verifyEmail(token: string): Promise<AuthResponse> {
    await delay(1000);

    // Find user by mock verification logic
    const user = MOCK_USERS[0]; // For demo, use first user
    if (user) {
      user.isEmailVerified = true;
    }

    return {
      success: true,
      message: 'تم تأكيد البريد الإلكتروني بنجاح',
    };
  }

  // Resend verification email
  static async resendVerification(email: string): Promise<AuthResponse> {
    await delay(1000);

    const user = MOCK_USERS.find(u => u.email === email);
    if (!user) {
      return {
        success: false,
        message: 'البريد الإلكتروني غير مسجل',
        errors: ['email_not_found'],
      };
    }

    return {
      success: true,
      message: 'تم إرسال رسالة التأكيد مرة أخرى',
    };
  }

  // Get stored user data
  static async getStoredUser(): Promise<User | null> {
    try {
      const userData = await AsyncStorage.getItem(this.USER_KEY);
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      return null;
    }
  }

  // Get stored token
  static async getStoredToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(this.TOKEN_KEY);
    } catch (error) {
      return null;
    }
  }

  // Logout function
  static async logout(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        this.TOKEN_KEY,
        this.REFRESH_TOKEN_KEY,
        this.USER_KEY,
      ]);
    } catch (error) {
      console.error('Logout error:', error);
    }
  }

  // Refresh token
  static async refreshToken(refreshToken: string): Promise<AuthResponse> {
    await delay(500);

    if (!refreshToken) {
      return {
        success: false,
        message: 'رمز التحديث غير صالح',
        errors: ['invalid_refresh_token'],
      };
    }

    // Generate new tokens
    const newToken = `mock_token_${Date.now()}_refreshed`;
    const newRefreshToken = `mock_refresh_${Date.now()}_refreshed`;

    return {
      success: true,
      data: {
        user: MOCK_USERS[0] as User,
        token: newToken,
        refreshToken: newRefreshToken,
      },
    };
  }

  // Update profile
  static async updateProfile(userId: string, profileData: Partial<User>): Promise<AuthResponse> {
    await delay(1000);

    const userIndex = MOCK_USERS.findIndex(u => u.id === userId);
    if (userIndex === -1) {
      return {
        success: false,
        message: 'المستخدم غير موجود',
        errors: ['user_not_found'],
      };
    }

    // Update user data
    MOCK_USERS[userIndex] = { ...MOCK_USERS[userIndex], ...profileData };

    // Update stored user data
    await AsyncStorage.setItem(this.USER_KEY, JSON.stringify(MOCK_USERS[userIndex]));

    return {
      success: true,
      data: {
        user: MOCK_USERS[userIndex] as User,
        token: await this.getStoredToken() || '',
        refreshToken: await AsyncStorage.getItem(this.REFRESH_TOKEN_KEY) || '',
      },
      message: 'تم تحديث الملف الشخصي بنجاح',
    };
  }

  // Change password
  static async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<AuthResponse> {
    await delay(1000);

    const user = MOCK_USERS.find(u => u.id === userId);
    if (!user) {
      return {
        success: false,
        message: 'المستخدم غير موجود',
        errors: ['user_not_found'],
      };
    }

    if (user.password !== currentPassword) {
      return {
        success: false,
        message: 'كلمة المرور الحالية غير صحيحة',
        errors: ['invalid_current_password'],
      };
    }

    // Update password
    user.password = newPassword;

    return {
      success: true,
      message: 'تم تغيير كلمة المرور بنجاح',
    };
  }
}