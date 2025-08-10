// تعريفات TypeScript الكاملة لتطبيق مزيون

// ==================== Base Types ====================
export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
  isDeleted?: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  error?: string;
  statusCode?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
  totalPages: number;
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Address {
  street?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  coordinates?: Coordinates;
}

// ==================== User & Auth Types ====================
export interface User extends BaseEntity {
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  bio?: string;
  company?: string;
  position?: string;
  website?: string;
  address?: Address;
  socialLinks?: SocialLink[];
  subscriptionPlan: SubscriptionPlan;
  subscriptionExpiry?: string;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  settings: UserSettings;
  stats: UserStats;
  referralCode: string;
  referredBy?: string;
}

export interface UserSettings {
  language: 'ar' | 'en';
  theme: 'light' | 'dark' | 'auto';
  notifications: NotificationSettings;
  privacy: PrivacySettings;
  preferences: UserPreferences;
}

export interface NotificationSettings {
  email: boolean;
  push: boolean;
  sms: boolean;
  marketing: boolean;
  analytics: boolean;
  referrals: boolean;
}

export interface PrivacySettings {
  profileVisibility: 'public' | 'private' | 'contacts';
  showEmail: boolean;
  showPhone: boolean;
  showAddress: boolean;
  allowContactRequests: boolean;
}

export interface UserPreferences {
  defaultCardTemplate: string;
  autoSaveCards: boolean;
  highQualityImages: boolean;
  analyticsTracking: boolean;
}

export interface UserStats {
  totalCards: number;
  totalViews: number;
  totalContacts: number;
  totalQRScans: number;
  totalReferrals: number;
  joinDate: string;
}

export interface SocialLink {
  platform: SocialPlatform;
  url: string;
  username?: string;
  isActive: boolean;
}

export type SocialPlatform =
  | 'facebook'
  | 'twitter'
  | 'instagram'
  | 'linkedin'
  | 'youtube'
  | 'tiktok'
  | 'snapchat'
  | 'whatsapp'
  | 'telegram'
  | 'discord'
  | 'website'
  | 'email'
  | 'phone';

export type SubscriptionPlan = 'free' | 'pro' | 'enterprise';

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone?: string;
  referralCode?: string;
  acceptTerms: boolean;
}

// ==================== Card Types ====================
export interface Card extends BaseEntity {
  userId: string;
  name: string;
  title?: string;
  company?: string;
  position?: string;
  email?: string;
  phone?: string;
  website?: string;
  bio?: string;
  avatar?: string;
  coverImage?: string;
  template: CardTemplate;
  customization: CardCustomization;
  socialLinks: SocialLink[];
  contactInfo: ContactInfo[];
  address?: Address;
  qrCode?: QRCodeData;
  isActive: boolean;
  isPublic: boolean;
  views: number;
  uniqueViews: number;
  lastViewedAt?: string;
  slug: string;
  tags: string[];
  analytics: CardAnalytics;
}

export interface CardTemplate {
  id: string;
  name: string;
  category: string;
  preview: string;
  isPremium: boolean;
  layout: CardLayout;
}

export interface CardLayout {
  type: 'modern' | 'classic' | 'minimal' | 'creative' | 'professional';
  orientation: 'portrait' | 'landscape';
  sections: CardSection[];
}

export interface CardSection {
  id: string;
  type: 'header' | 'contact' | 'social' | 'bio' | 'gallery' | 'qr' | 'custom';
  position: number;
  isVisible: boolean;
  settings: Record<string, any>;
}

export interface CardCustomization {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: string;
  fontSize: number;
  borderRadius: number;
  spacing: number;
  shadowIntensity: number;
  animation?: string;
  customCSS?: string;
}

export interface ContactInfo {
  type: 'email' | 'phone' | 'website' | 'address' | 'custom';
  label: string;
  value: string;
  icon?: string;
  isVisible: boolean;
  isPrimary: boolean;
}

export interface CardAnalytics {
  views: ViewAnalytics[];
  interactions: InteractionAnalytics[];
  shares: ShareAnalytics[];
  qrScans: QRScanAnalytics[];
}

// ==================== Contact Types ====================
export interface Contact extends BaseEntity {
  userId: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  position?: string;
  avatar?: string;
  cardId?: string;
  notes?: string;
  tags: string[];
  source: ContactSource;
  lastInteraction?: string;
  interactionCount: number;
  isFavorite: boolean;
  customFields: CustomField[];
  socialLinks: SocialLink[];
  address?: Address;
}

export type ContactSource = 'qr_scan' | 'manual' | 'import' | 'card_view' | 'referral';

export interface CustomField {
  id: string;
  label: string;
  value: string;
  type: 'text' | 'email' | 'phone' | 'url' | 'date' | 'number';
}

// ==================== QR Code Types ====================
export interface QRCodeData extends BaseEntity {
  userId: string;
  cardId?: string;
  type: QRType;
  data: string;
  customization: QRCustomization;
  analytics: QRAnalytics;
  isActive: boolean;
  expiresAt?: string;
  name: string;
  description?: string;
}

export type QRType =
  | 'card'
  | 'url'
  | 'text'
  | 'email'
  | 'phone'
  | 'sms'
  | 'wifi'
  | 'vcard'
  | 'location'
  | 'event';

export interface QRCustomization {
  size: number;
  foregroundColor: string;
  backgroundColor: string;
  logoUrl?: string;
  logoSize: number;
  pattern: QRPattern;
  cornerStyle: QRCornerStyle;
  dotStyle: QRDotStyle;
  margin: number;
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H';
}

export type QRPattern = 'square' | 'dots' | 'rounded' | 'extra-rounded' | 'classy' | 'classy-rounded';
export type QRCornerStyle = 'square' | 'dot' | 'rounded';
export type QRDotStyle = 'square' | 'dots' | 'rounded' | 'extra-rounded' | 'classy' | 'classy-rounded';

export interface QRAnalytics {
  totalScans: number;
  uniqueScans: number;
  scansByDate: DateAnalytics[];
  scansByDevice: DeviceAnalytics[];
  scansByLocation: LocationAnalytics[];
  lastScannedAt?: string;
}

// ==================== Analytics Types ====================
export interface ViewAnalytics {
  date: string;
  views: number;
  uniqueViews: number;
  deviceType: DeviceType;
  location?: LocationData;
  referrer?: string;
  duration?: number;
}

export interface InteractionAnalytics {
  date: string;
  type: InteractionType;
  elementId?: string;
  count: number;
  deviceType: DeviceType;
  location?: LocationData;
}

export interface ShareAnalytics {
  date: string;
  platform: SocialPlatform;
  count: number;
  deviceType: DeviceType;
  location?: LocationData;
}

export interface QRScanAnalytics {
  date: string;
  qrId: string;
  scans: number;
  uniqueScans: number;
  deviceType: DeviceType;
  location?: LocationData;
}

export interface DateAnalytics {
  date: string;
  value: number;
}

export interface DeviceAnalytics {
  deviceType: DeviceType;
  count: number;
  percentage: number;
}

export interface LocationAnalytics {
  country: string;
  city?: string;
  count: number;
  percentage: number;
}

export type DeviceType = 'mobile' | 'tablet' | 'desktop' | 'unknown';
export type InteractionType =
  | 'click'
  | 'tap'
  | 'call'
  | 'email'
  | 'message'
  | 'download'
  | 'share'
  | 'save_contact'
  | 'copy';

export interface LocationData {
  country: string;
  city?: string;
  region?: string;
  coordinates?: Coordinates;
  timezone?: string;
}

// ==================== Referral Types ====================
export interface Referral extends BaseEntity {
  referrerId: string;
  refereeId?: string;
  referralCode: string;
  email?: string;
  status: ReferralStatus;
  reward: ReferralReward;
  conversionDate?: string;
  metadata?: Record<string, any>;
}

export type ReferralStatus = 'pending' | 'completed' | 'expired' | 'cancelled';

export interface ReferralReward {
  type: 'discount' | 'credit' | 'free_period' | 'upgrade';
  value: number;
  currency?: string;
  description: string;
  isUsed: boolean;
  usedAt?: string;
  expiresAt?: string;
}

export interface ReferralStats {
  totalReferrals: number;
  completedReferrals: number;
  pendingReferrals: number;
  totalEarnings: number;
  availableRewards: ReferralReward[];
  leaderboardPosition?: number;
}

// ==================== Navigation Types ====================
export type RootStackParamList = {
  // Auth Stack
  Auth: undefined;
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  Onboarding: undefined;

  // Main Stack
  Main: undefined;

  // Tab Navigator
  Dashboard: undefined;
  Cards: undefined;
  QRGenerator: undefined;
  Contacts: undefined;
  Profile: undefined;

  // Cards Stack
  CreateCard: { templateId?: string };
  EditCard: { cardId: string };
  CardView: { cardId: string; slug?: string };
  CardDetails: { cardId: string };
  Templates: undefined;

  // QR Stack
  QRScanner: undefined;
  QRHistory: undefined;
  QRCustomizer: { qrId?: string };

  // Contacts Stack
  ContactDetails: { contactId: string };
  AddContact: { data?: Partial<Contact> };

  // Profile Stack
  EditProfile: undefined;
  Settings: undefined;
  Subscription: undefined;

  // Analytics Stack
  Analytics: undefined;
  DetailedAnalytics: { cardId: string };

  // Referrals Stack
  Referrals: undefined;
  InviteFriends: undefined;

  // Misc Stack
  Help: undefined;
  About: undefined;
  Privacy: undefined;
  Terms: undefined;
};

export type TabParamList = {
  Dashboard: undefined;
  Cards: undefined;
  QRGenerator: undefined;
  Contacts: undefined;
  Profile: undefined;
};

// ==================== Form Types ====================
export interface FormField {
  name: string;
  label: string;
  type: 'text' | 'email' | 'password' | 'phone' | 'url' | 'textarea' | 'select' | 'multiselect' | 'date' | 'file';
  placeholder?: string;
  required?: boolean;
  validation?: ValidationRule[];
  options?: SelectOption[];
  icon?: string;
}

export interface ValidationRule {
  type: 'required' | 'email' | 'phone' | 'url' | 'minLength' | 'maxLength' | 'pattern' | 'custom';
  value?: any;
  message: string;
}

export interface SelectOption {
  label: string;
  value: string | number;
  icon?: string;
}

// ==================== UI Component Types ====================
export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
  icon?: string;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
  style?: any;
}

export interface InputProps {
  label?: string;
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
  type?: 'text' | 'email' | 'password' | 'phone' | 'number';
  multiline?: boolean;
  numberOfLines?: number;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  icon?: string;
  iconPosition?: 'left' | 'right';
  onIconPress?: () => void;
  style?: any;
}

export interface ModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  size?: 'small' | 'medium' | 'large' | 'fullscreen';
  position?: 'center' | 'bottom' | 'top';
  animated?: boolean;
  backdropClosable?: boolean;
}

// ==================== State Management Types ====================
export interface AppState {
  // Auth State
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  // Cards State
  cards: Card[];
  selectedCard: Card | null;
  cardTemplates: CardTemplate[];

  // Contacts State
  contacts: Contact[];
  selectedContact: Contact | null;
  contactFilters: ContactFilters;

  // QR State
  qrCodes: QRCodeData[];
  qrHistory: QRScanHistory[];
  selectedQR: QRCodeData | null;

  // Analytics State
  analytics: AnalyticsData;

  // Referrals State
  referralStats: ReferralStats;
  referrals: Referral[];

  // UI State
  theme: 'light' | 'dark';
  language: 'ar' | 'en';
  isOnline: boolean;
  notifications: Notification[];
}

export interface ContactFilters {
  search: string;
  tags: string[];
  source: ContactSource[];
  sortBy: 'name' | 'date' | 'interaction';
  sortOrder: 'asc' | 'desc';
}

export interface QRScanHistory {
  id: string;
  qrId: string;
  data: string;
  type: QRType;
  scannedAt: string;
  location?: LocationData;
  deviceType: DeviceType;
}

export interface AnalyticsData {
  overview: AnalyticsOverview;
  cardAnalytics: Record<string, CardAnalytics>;
  qrAnalytics: Record<string, QRAnalytics>;
  dateRange: DateRange;
}

export interface AnalyticsOverview {
  totalViews: number;
  totalUniqueViews: number;
  totalContacts: number;
  totalQRScans: number;
  growthRate: number;
  topPerformingCard?: string;
}

export interface DateRange {
  start: string;
  end: string;
  period: 'day' | 'week' | 'month' | 'year' | 'custom';
}

export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  actionUrl?: string;
}

// ==================== Utility Types ====================
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>;

export interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

// ==================== Export All ====================
export * from './auth';
export * from './cards';
export * from './contacts';
export * from './qr';
export * from './analytics';
export * from './referrals';
export * from './navigation';
