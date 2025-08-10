import AsyncStorage from '@react-native-async-storage/async-storage';

// Mock card templates
const CARD_TEMPLATES = [
  {
    id: 'template_1',
    name: 'بطاقة كلاسيكية',
    category: 'business',
    thumbnail: 'https://via.placeholder.com/300x180/2563eb/ffffff?text=Classic',
    preview: 'https://via.placeholder.com/400x240/2563eb/ffffff?text=Classic+Preview',
    isPremium: false,
    colors: {
      primary: '#2563eb',
      secondary: '#f8fafc',
      accent: '#0ea5e9',
      text: '#1e293b',
    },
    layout: 'classic',
    features: ['contact_info', 'social_links', 'logo'],
  },
  {
    id: 'template_2',
    name: 'بطاقة حديثة',
    category: 'creative',
    thumbnail: 'https://via.placeholder.com/300x180/7c3aed/ffffff?text=Modern',
    preview: 'https://via.placeholder.com/400x240/7c3aed/ffffff?text=Modern+Preview',
    isPremium: true,
    colors: {
      primary: '#7c3aed',
      secondary: '#f3f4f6',
      accent: '#a855f7',
      text: '#111827',
    },
    layout: 'modern',
    features: ['contact_info', 'social_links', 'logo', 'qr_code', 'portfolio'],
  },
  {
    id: 'template_3',
    name: 'بطاقة أنيقة',
    category: 'elegant',
    thumbnail: 'https://via.placeholder.com/300x180/059669/ffffff?text=Elegant',
    preview: 'https://via.placeholder.com/400x240/059669/ffffff?text=Elegant+Preview',
    isPremium: true,
    colors: {
      primary: '#059669',
      secondary: '#ecfdf5',
      accent: '#10b981',
      text: '#064e3b',
    },
    layout: 'elegant',
    features: ['contact_info', 'social_links', 'logo', 'qr_code', 'gallery'],
  },
];

// Mock user cards
const MOCK_CARDS = [
  {
    id: 'card_1',
    userId: '1',
    templateId: 'template_1',
    name: 'بطاقة العمل الرئيسية',
    isDefault: true,
    isActive: true,
    data: {
      personal: {
        name: 'أحمد محمد',
        title: 'مطور تطبيقات',
        company: 'شركة التكنولوجيا المتقدمة',
        avatar: 'https://via.placeholder.com/150x150/2563eb/ffffff?text=AM',
        coverImage: null,
      },
      contact: {
        phone: '+201234567890',
        email: 'ahmed@example.com',
        website: 'https://example.com',
        address: 'القاهرة، مصر',
      },
      social: {
        linkedin: 'https://linkedin.com/in/ahmed-example',
        twitter: '@ahmed_example',
        instagram: '',
        facebook: '',
        youtube: '',
        github: 'https://github.com/ahmed-example',
      },
      business: {
        description: 'مطور تطبيقات محترف متخصص في React Native وتطوير التطبيقات المحمولة',
        services: ['تطوير التطبيقات', 'استشارات تقنية', 'تدريب البرمجة'],
        workingHours: 'الأحد - الخميس: 9 ص - 6 م',
        languages: ['العربية', 'الإنجليزية'],
      },
      customFields: [
        {
          id: 'field_1',
          label: 'WhatsApp',
          value: '+201234567890',
          type: 'phone',
          icon: 'whatsapp',
        },
        {
          id: 'field_2',
          label: 'Telegram',
          value: '@ahmed_dev',
          type: 'text',
          icon: 'telegram',
        },
      ],
    },
    design: {
      colors: CARD_TEMPLATES[0].colors,
      font: 'Cairo',
      layout: 'classic',
      showQR: true,
      showLogo: true,
      backgroundImage: null,
    },
    analytics: {
      views: 245,
      contacts: 32,
      shares: 18,
      clicksByLink: {
        phone: 45,
        email: 28,
        website: 67,
        linkedin: 23,
        whatsapp: 89,
      },
    },
    settings: {
      isPublic: true,
      requiresPassword: false,
      password: null,
      allowDownload: true,
      showAnalytics: true,
      notifications: {
        onView: true,
        onContact: true,
        onShare: false,
      },
    },
    createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
    lastViewedAt: new Date().toISOString(),
  },
  {
    id: 'card_2',
    userId: '1',
    templateId: 'template_2',
    name: 'بطاقة شخصية',
    isDefault: false,
    isActive: true,
    data: {
      personal: {
        name: 'أحمد محمد',
        title: 'مبرمج مستقل',
        company: 'العمل الحر',
        avatar: 'https://via.placeholder.com/150x150/7c3aed/ffffff?text=AM',
        coverImage: 'https://via.placeholder.com/600x200/7c3aed/ffffff?text=Cover',
      },
      contact: {
        phone: '+201234567890',
        email: 'ahmed.freelance@example.com',
        website: 'https://ahmed-portfolio.com',
        address: 'القاهرة، مصر',
      },
      social: {
        linkedin: 'https://linkedin.com/in/ahmed-example',
        twitter: '@ahmed_example',
        instagram: '@ahmed.dev',
        facebook: '',
        youtube: 'https://youtube.com/@ahmed-dev',
        github: 'https://github.com/ahmed-example',
      },
      business: {
        description: 'مبرمج مستقل متخصص في تطوير تطبيقات الويب والموبايل',
        services: ['تطوير مواقع الويب', 'تطبيقات الموبايل', 'استشارات تقنية'],
        workingHours: 'متاح 24/7',
        languages: ['العربية', 'الإنجليزية', 'الفرنسية'],
      },
      customFields: [
        {
          id: 'field_3',
          label: 'Discord',
          value: 'ahmed#1234',
          type: 'text',
          icon: 'discord',
        },
      ],
    },
    design: {
      colors: CARD_TEMPLATES[1].colors,
      font: 'Cairo',
      layout: 'modern',
      showQR: true,
      showLogo: false,
      backgroundImage: 'https://via.placeholder.com/400x240/7c3aed/ffffff?text=Background',
    },
    analytics: {
      views: 89,
      contacts: 12,
      shares: 5,
      clicksByLink: {
        phone: 15,
        email: 8,
        website: 34,
        linkedin: 7,
        github: 25,
      },
    },
    settings: {
      isPublic: true,
      requiresPassword: false,
      password: null,
      allowDownload: true,
      showAnalytics: true,
      notifications: {
        onView: true,
        onContact: true,
        onShare: true,
      },
    },
    createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    lastViewedAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
  },
];

export interface Card {
  id: string;
  userId: string;
  templateId: string;
  name: string;
  isDefault: boolean;
  isActive: boolean;
  data: CardData;
  design: CardDesign;
  analytics: CardAnalytics;
  settings: CardSettings;
  createdAt: string;
  updatedAt: string;
  lastViewedAt: string;
}

export interface CardData {
  personal: {
    name: string;
    title: string;
    company: string;
    avatar?: string;
    coverImage?: string;
  };
  contact: {
    phone?: string;
    email?: string;
    website?: string;
    address?: string;
  };
  social: {
    linkedin?: string;
    twitter?: string;
    instagram?: string;
    facebook?: string;
    youtube?: string;
    github?: string;
  };
  business: {
    description?: string;
    services?: string[];
    workingHours?: string;
    languages?: string[];
  };
  customFields: CustomField[];
}

export interface CustomField {
  id: string;
  label: string;
  value: string;
  type: 'text' | 'phone' | 'email' | 'url';
  icon?: string;
}

export interface CardDesign {
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    text: string;
  };
  font: string;
  layout: string;
  showQR: boolean;
  showLogo: boolean;
  backgroundImage?: string;
}

export interface CardAnalytics {
  views: number;
  contacts: number;
  shares: number;
  clicksByLink: Record<string, number>;
}

export interface CardSettings {
  isPublic: boolean;
  requiresPassword: boolean;
  password?: string;
  allowDownload: boolean;
  showAnalytics: boolean;
  notifications: {
    onView: boolean;
    onContact: boolean;
    onShare: boolean;
  };
}

export interface CardTemplate {
  id: string;
  name: string;
  category: string;
  thumbnail: string;
  preview: string;
  isPremium: boolean;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    text: string;
  };
  layout: string;
  features: string[];
}

export interface CreateCardData {
  name: string;
  templateId: string;
  data: Partial<CardData>;
  design?: Partial<CardDesign>;
}

export interface CardsResponse {
  success: boolean;
  data?: {
    cards?: Card[];
    card?: Card;
    templates?: CardTemplate[];
    analytics?: any;
  };
  message?: string;
  errors?: string[];
}

// Simulate network delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export class CardsService {
  private static readonly CARDS_KEY = 'user_cards';

  // Get user cards
  static async getUserCards(userId: string): Promise<CardsResponse> {
    await delay(1000);

    try {
      // Get cards from storage or use mock data
      const storedCards = await AsyncStorage.getItem(this.CARDS_KEY);
      let userCards = storedCards ? JSON.parse(storedCards) : MOCK_CARDS;

      // Filter cards by user ID
      userCards = userCards.filter((card: Card) => card.userId === userId);

      return {
        success: true,
        data: { cards: userCards },
      };
    } catch (error) {
      return {
        success: false,
        message: 'حدث خطأ في جلب البطاقات',
        errors: ['fetch_error'],
      };
    }
  }

  // Get card by ID
  static async getCard(cardId: string): Promise<CardsResponse> {
    await delay(500);

    try {
      const storedCards = await AsyncStorage.getItem(this.CARDS_KEY);
      const cards = storedCards ? JSON.parse(storedCards) : MOCK_CARDS;

      const card = cards.find((c: Card) => c.id === cardId);
      if (!card) {
        return {
          success: false,
          message: 'البطاقة غير موجودة',
          errors: ['card_not_found'],
        };
      }

      // Update view count and last viewed
      card.analytics.views += 1;
      card.lastViewedAt = new Date().toISOString();

      // Update storage
      await AsyncStorage.setItem(this.CARDS_KEY, JSON.stringify(cards));

      return {
        success: true,
        data: { card },
      };
    } catch (error) {
      return {
        success: false,
        message: 'حدث خطأ في جلب البطاقة',
        errors: ['fetch_error'],
      };
    }
  }

  // Create new card
  static async createCard(userId: string, cardData: CreateCardData): Promise<CardsResponse> {
    await delay(1500);

    try {
      const storedCards = await AsyncStorage.getItem(this.CARDS_KEY);
      const cards = storedCards ? JSON.parse(storedCards) : [...MOCK_CARDS];

      // Find template
      const template = CARD_TEMPLATES.find(t => t.id === cardData.templateId);
      if (!template) {
        return {
          success: false,
          message: 'القالب غير موجود',
          errors: ['template_not_found'],
        };
      }

      // Create new card
      const newCard: Card = {
        id: `card_${Date.now()}`,
        userId,
        templateId: cardData.templateId,
        name: cardData.name,
        isDefault: cards.filter((c: Card) => c.userId === userId).length === 0,
        isActive: true,
        data: {
          personal: {
            name: '',
            title: '',
            company: '',
            ...cardData.data?.personal,
          },
          contact: {
            ...cardData.data?.contact,
          },
          social: {
            ...cardData.data?.social,
          },
          business: {
            ...cardData.data?.business,
          },
          customFields: cardData.data?.customFields || [],
        },
        design: {
          colors: template.colors,
          font: 'Cairo',
          layout: template.layout,
          showQR: true,
          showLogo: true,
          ...cardData.design,
        },
        analytics: {
          views: 0,
          contacts: 0,
          shares: 0,
          clicksByLink: {},
        },
        settings: {
          isPublic: true,
          requiresPassword: false,
          allowDownload: true,
          showAnalytics: true,
          notifications: {
            onView: true,
            onContact: true,
            onShare: false,
          },
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        lastViewedAt: new Date().toISOString(),
      };

      cards.push(newCard);
      await AsyncStorage.setItem(this.CARDS_KEY, JSON.stringify(cards));

      return {
        success: true,
        data: { card: newCard },
        message: 'تم إنشاء البطاقة بنجاح',
      };
    } catch (error) {
      return {
        success: false,
        message: 'حدث خطأ في إنشاء البطاقة',
        errors: ['create_error'],
      };
    }
  }

  // Update card
  static async updateCard(cardId: string, updateData: Partial<Card>): Promise<CardsResponse> {
    await delay(1000);

    try {
      const storedCards = await AsyncStorage.getItem(this.CARDS_KEY);
      const cards = storedCards ? JSON.parse(storedCards) : MOCK_CARDS;

      const cardIndex = cards.findIndex((c: Card) => c.id === cardId);
      if (cardIndex === -1) {
        return {
          success: false,
          message: 'البطاقة غير موجودة',
          errors: ['card_not_found'],
        };
      }

      // Update card
      cards[cardIndex] = {
        ...cards[cardIndex],
        ...updateData,
        updatedAt: new Date().toISOString(),
      };

      await AsyncStorage.setItem(this.CARDS_KEY, JSON.stringify(cards));

      return {
        success: true,
        data: { card: cards[cardIndex] },
        message: 'تم تحديث البطاقة بنجاح',
      };
    } catch (error) {
      return {
        success: false,
        message: 'حدث خطأ في تحديث البطاقة',
        errors: ['update_error'],
      };
    }
  }

  // Delete card
  static async deleteCard(cardId: string): Promise<CardsResponse> {
    await delay(800);

    try {
      const storedCards = await AsyncStorage.getItem(this.CARDS_KEY);
      const cards = storedCards ? JSON.parse(storedCards) : MOCK_CARDS;

      const cardIndex = cards.findIndex((c: Card) => c.id === cardId);
      if (cardIndex === -1) {
        return {
          success: false,
          message: 'البطاقة غير موجودة',
          errors: ['card_not_found'],
        };
      }

      // Remove card
      cards.splice(cardIndex, 1);
      await AsyncStorage.setItem(this.CARDS_KEY, JSON.stringify(cards));

      return {
        success: true,
        message: 'تم حذف البطاقة بنجاح',
      };
    } catch (error) {
      return {
        success: false,
        message: 'حدث خطأ في حذف البطاقة',
        errors: ['delete_error'],
      };
    }
  }

  // Get card templates
  static async getTemplates(): Promise<CardsResponse> {
    await delay(500);

    return {
      success: true,
      data: { templates: CARD_TEMPLATES },
    };
  }

  // Set default card
  static async setDefaultCard(userId: string, cardId: string): Promise<CardsResponse> {
    await delay(500);

    try {
      const storedCards = await AsyncStorage.getItem(this.CARDS_KEY);
      const cards = storedCards ? JSON.parse(storedCards) : MOCK_CARDS;

      // Remove default from all user cards
      cards.forEach((card: Card) => {
        if (card.userId === userId) {
          card.isDefault = card.id === cardId;
        }
      });

      await AsyncStorage.setItem(this.CARDS_KEY, JSON.stringify(cards));

      return {
        success: true,
        message: 'تم تعيين البطاقة الافتراضية بنجاح',
      };
    } catch (error) {
      return {
        success: false,
        message: 'حدث خطأ في تعيين البطاقة الافتراضية',
        errors: ['update_error'],
      };
    }
  }

  // Toggle card status
  static async toggleCardStatus(cardId: string): Promise<CardsResponse> {
    await delay(500);

    try {
      const storedCards = await AsyncStorage.getItem(this.CARDS_KEY);
      const cards = storedCards ? JSON.parse(storedCards) : MOCK_CARDS;

      const cardIndex = cards.findIndex((c: Card) => c.id === cardId);
      if (cardIndex === -1) {
        return {
          success: false,
          message: 'البطاقة غير موجودة',
          errors: ['card_not_found'],
        };
      }

      // Toggle status
      cards[cardIndex].isActive = !cards[cardIndex].isActive;
      cards[cardIndex].updatedAt = new Date().toISOString();

      await AsyncStorage.setItem(this.CARDS_KEY, JSON.stringify(cards));

      return {
        success: true,
        data: { card: cards[cardIndex] },
        message: `تم ${cards[cardIndex].isActive ? 'تفعيل' : 'إلغاء تفعيل'} البطاقة`,
      };
    } catch (error) {
      return {
        success: false,
        message: 'حدث خطأ في تغيير حالة البطاقة',
        errors: ['update_error'],
      };
    }
  }

  // Get card analytics
  static async getCardAnalytics(cardId: string): Promise<CardsResponse> {
    await delay(800);

    try {
      const storedCards = await AsyncStorage.getItem(this.CARDS_KEY);
      const cards = storedCards ? JSON.parse(storedCards) : MOCK_CARDS;

      const card = cards.find((c: Card) => c.id === cardId);
      if (!card) {
        return {
          success: false,
          message: 'البطاقة غير موجودة',
          errors: ['card_not_found'],
        };
      }

      // Generate detailed analytics
      const analytics = {
        ...card.analytics,
        recentViews: [
          { date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), views: 12 },
          { date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), views: 8 },
          { date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), views: 15 },
          { date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(), views: 6 },
          { date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), views: 10 },
        ],
        topCountries: [
          { country: 'Egypt', views: 156 },
          { country: 'Saudi Arabia', views: 45 },
          { country: 'UAE', views: 32 },
          { country: 'Others', views: 12 },
        ],
        deviceTypes: {
          mobile: 75,
          desktop: 20,
          tablet: 5,
        },
      };

      return {
        success: true,
        data: { analytics },
      };
    } catch (error) {
      return {
        success: false,
        message: 'حدث خطأ في جلب إحصائيات البطاقة',
        errors: ['fetch_error'],
      };
    }
  }

  // Share card
  static async shareCard(cardId: string, method: string): Promise<CardsResponse> {
    await delay(300);

    try {
      const storedCards = await AsyncStorage.getItem(this.CARDS_KEY);
      const cards = storedCards ? JSON.parse(storedCards) : MOCK_CARDS;

      const cardIndex = cards.findIndex((c: Card) => c.id === cardId);
      if (cardIndex === -1) {
        return {
          success: false,
          message: 'البطاقة غير موجودة',
          errors: ['card_not_found'],
        };
      }

      // Update share count
      cards[cardIndex].analytics.shares += 1;
      await AsyncStorage.setItem(this.CARDS_KEY, JSON.stringify(cards));

      return {
        success: true,
        message: 'تم مشاركة البطاقة بنجاح',
      };
    } catch (error) {
      return {
        success: false,
        message: 'حدث خطأ في مشاركة البطاقة',
        errors: ['share_error'],
      };
    }
  }
}