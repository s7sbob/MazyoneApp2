import { StateCreator } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Card,
  CardTemplate,
  CardCustomization,
  ContactInfo,
  SocialLink,
  CardAnalytics,
  ApiResponse,
  PaginatedResponse,
  ViewAnalytics,
  InteractionAnalytics,
} from '../../types';

// Storage Keys
const STORAGE_KEYS = {
  CARDS: 'user_cards',
  TEMPLATES: 'card_templates',
  ANALYTICS: 'cards_analytics',
  DRAFT_CARD: 'draft_card',
  CARD_SETTINGS: 'card_settings',
} as const;

// Cards State Interface
export interface CardsState {
  // Cards Data
  cards: Card[];
  selectedCard: Card | null;
  draftCard: Partial<Card> | null;

  // Templates
  templates: CardTemplate[];
  selectedTemplate: CardTemplate | null;

  // Loading States
  isLoading: boolean;
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
  isPublishing: boolean;
  isFetchingTemplates: boolean;
  isGeneratingPreview: boolean;

  // Filters & Search
  searchQuery: string;
  filterTags: string[];
  sortBy: 'name' | 'date' | 'views' | 'interactions';
  sortOrder: 'asc' | 'desc';
  showInactive: boolean;

  // Analytics
  analytics: Record<string, CardAnalytics>;
  overallStats: {
    totalViews: number;
    totalUniqueViews: number;
    totalInteractions: number;
    averageViewTime: number;
    topPerformingCard: string | null;
    growthRate: number;
  };

  // UI State
  viewMode: 'grid' | 'list';
  previewCard: Card | null;
  isPreviewVisible: boolean;

  // Error Handling
  error: string | null;
  createError: string | null;
  updateError: string | null;
  deleteError: string | null;

  // Pagination
  currentPage: number;
  totalPages: number;
  hasMore: boolean;

  // Sharing
  shareUrl: string | null;
  isGeneratingShareUrl: boolean;
}

// Cards Actions Interface
export interface CardsActions {
  // CRUD Operations
  createCard: (cardData: Partial<Card>) => Promise<Card | null>;
  updateCard: (cardId: string, updates: Partial<Card>) => Promise<boolean>;
  deleteCard: (cardId: string) => Promise<boolean>;
  duplicateCard: (cardId: string) => Promise<Card | null>;

  // Card Management
  publishCard: (cardId: string) => Promise<boolean>;
  unpublishCard: (cardId: string) => Promise<boolean>;
  toggleCardStatus: (cardId: string) => Promise<boolean>;
  archiveCard: (cardId: string) => Promise<boolean>;
  restoreCard: (cardId: string) => Promise<boolean>;

  // Bulk Operations
  bulkDeleteCards: (cardIds: string[]) => Promise<boolean>;
  bulkPublishCards: (cardIds: string[]) => Promise<boolean>;
  bulkUnpublishCards: (cardIds: string[]) => Promise<boolean>;

  // Data Loading
  loadUserCards: (refresh?: boolean) => Promise<boolean>;
  loadMoreCards: () => Promise<boolean>;
  loadCardById: (cardId: string) => Promise<Card | null>;
  loadCardBySlug: (slug: string) => Promise<Card | null>;

  // Templates
  loadTemplates: () => Promise<boolean>;
  selectTemplate: (template: CardTemplate) => void;
  createCustomTemplate: (templateData: Partial<CardTemplate>) => Promise<CardTemplate | null>;

  // Search & Filter
  searchCards: (query: string) => void;
  setFilterTags: (tags: string[]) => void;
  setSortBy: (field: 'name' | 'date' | 'views' | 'interactions') => void;
  setSortOrder: (order: 'asc' | 'desc') => void;
  toggleShowInactive: () => void;
  clearFilters: () => void;

  // Analytics
  loadCardAnalytics: (cardId: string) => Promise<boolean>;
  loadOverallAnalytics: () => Promise<boolean>;
  trackCardView: (cardId: string, viewData: Partial<ViewAnalytics>) => Promise<boolean>;
  trackCardInteraction: (cardId: string, interactionData: Partial<InteractionAnalytics>) => Promise<boolean>;

  // Customization
  updateCardCustomization: (cardId: string, customization: Partial<CardCustomization>) => Promise<boolean>;
  resetCardCustomization: (cardId: string) => Promise<boolean>;
  previewCustomization: (cardId: string, customization: CardCustomization) => void;

  // Contact Info Management
  addContactInfo: (cardId: string, contactInfo: ContactInfo) => Promise<boolean>;
  updateContactInfo: (cardId: string, contactInfoId: string, updates: Partial<ContactInfo>) => Promise<boolean>;
  removeContactInfo: (cardId: string, contactInfoId: string) => Promise<boolean>;
  reorderContactInfo: (cardId: string, contactInfoIds: string[]) => Promise<boolean>;

  // Social Links Management
  addSocialLink: (cardId: string, socialLink: SocialLink) => Promise<boolean>;
  updateSocialLink: (cardId: string, platform: string, updates: Partial<SocialLink>) => Promise<boolean>;
  removeSocialLink: (cardId: string, platform: string) => Promise<boolean>;

  // Sharing
  generateShareUrl: (cardId: string) => Promise<string | null>;
  getCardQRCode: (cardId: string) => Promise<string | null>;
  exportCard: (cardId: string, format: 'pdf' | 'image' | 'vcard') => Promise<string | null>;

  // Draft Management
  saveDraft: (cardData: Partial<Card>) => Promise<boolean>;
  loadDraft: () => Promise<Partial<Card> | null>;
  clearDraft: () => Promise<boolean>;

  // UI State Management
  setSelectedCard: (card: Card | null) => void;
  setPreviewCard: (card: Card | null) => void;
  togglePreviewVisibility: () => void;
  setViewMode: (mode: 'grid' | 'list') => void;

  // Storage Management
  syncCardsToStorage: () => Promise<boolean>;
  loadCardsFromStorage: () => Promise<boolean>;

  // Utilities
  clearError: () => void;
  clearCreateError: () => void;
  clearUpdateError: () => void;
  clearDeleteError: () => void;
  resetState: () => void;
}

// Combined Cards Slice Type
export type CardsSlice = CardsState & CardsActions;

// Default Card Template
const defaultTemplate: CardTemplate = {
  id: 'modern-default',
  name: 'Modern',
  category: 'Professional',
  preview: 'modern_preview.png',
  isPremium: false,
  layout: {
    type: 'modern',
    orientation: 'portrait',
    sections: [
      {
        id: 'header',
        type: 'header',
        position: 1,
        isVisible: true,
        settings: { showAvatar: true, showCover: true },
      },
      {
        id: 'contact',
        type: 'contact',
        position: 2,
        isVisible: true,
        settings: { layout: 'vertical' },
      },
      {
        id: 'social',
        type: 'social',
        position: 3,
        isVisible: true,
        settings: { showLabels: false, iconStyle: 'filled' },
      },
      {
        id: 'bio',
        type: 'bio',
        position: 4,
        isVisible: true,
        settings: { maxLength: 200 },
      },
    ],
  },
};

// Default Customization
const defaultCustomization: CardCustomization = {
  primaryColor: '#006BE3',
  secondaryColor: '#FACC15',
  accentColor: '#7EDDB9',
  backgroundColor: '#FFFFFF',
  textColor: '#2D2D2D',
  fontFamily: 'Cairo',
  fontSize: 16,
  borderRadius: 12,
  spacing: 16,
  shadowIntensity: 0.1,
};

// Create Cards Slice
export const createCardsSlice: StateCreator<
  CardsSlice,
  [],
  [],
  CardsSlice
> = (set, get) => ({
  // Initial State
  cards: [],
  selectedCard: null,
  draftCard: null,

  templates: [],
  selectedTemplate: null,

  isLoading: false,
  isCreating: false,
  isUpdating: false,
  isDeleting: false,
  isPublishing: false,
  isFetchingTemplates: false,
  isGeneratingPreview: false,

  searchQuery: '',
  filterTags: [],
  sortBy: 'date',
  sortOrder: 'desc',
  showInactive: false,

  analytics: {},
  overallStats: {
    totalViews: 0,
    totalUniqueViews: 0,
    totalInteractions: 0,
    averageViewTime: 0,
    topPerformingCard: null,
    growthRate: 0,
  },

  viewMode: 'grid',
  previewCard: null,
  isPreviewVisible: false,

  error: null,
  createError: null,
  updateError: null,
  deleteError: null,

  currentPage: 1,
  totalPages: 1,
  hasMore: false,

  shareUrl: null,
  isGeneratingShareUrl: false,

  // CRUD Operations
  createCard: async (cardData: Partial<Card>) => {
    try {
      set({ isCreating: true, createError: null, error: null });

      // Generate unique ID and slug
      const cardId = generateCardId();
      const slug = generateSlug(cardData.name || 'بطاقة جديدة');

      // Create new card with defaults
      const newCard: Card = {
        id: cardId,
        userId: 'current_user_id', // Get from auth state
        name: cardData.name || 'بطاقة جديدة',
        title: cardData.title || '',
        company: cardData.company || '',
        position: cardData.position || '',
        email: cardData.email || '',
        phone: cardData.phone || '',
        website: cardData.website || '',
        bio: cardData.bio || '',
        avatar: cardData.avatar || null,
        coverImage: cardData.coverImage || null,
        template: cardData.template || defaultTemplate,
        customization: cardData.customization || defaultCustomization,
        socialLinks: cardData.socialLinks || [],
        contactInfo: cardData.contactInfo || [],
        address: cardData.address || undefined,
        qrCode: undefined,
        isActive: cardData.isActive !== undefined ? cardData.isActive : true,
        isPublic: cardData.isPublic !== undefined ? cardData.isPublic : true,
        views: 0,
        uniqueViews: 0,
        lastViewedAt: undefined,
        slug,
        tags: cardData.tags || [],
        analytics: {
          views: [],
          interactions: [],
          shares: [],
          qrScans: [],
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Call API
      const response = await mockCreateCardAPI(newCard);

      if (response.success && response.data) {
        const createdCard = response.data;

        // Update state
        set(state => ({
          cards: [createdCard, ...state.cards],
          selectedCard: createdCard,
          isCreating: false,
        }));

        // Save to storage
        await get().syncCardsToStorage();

        // Clear draft
        await get().clearDraft();

        return createdCard;
      } else {
        throw new Error(response.error || 'فشل في إنشاء البطاقة');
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

  updateCard: async (cardId: string, updates: Partial<Card>) => {
    try {
      set({ isUpdating: true, updateError: null, error: null });

      const existingCard = get().cards.find(card => card.id === cardId);
      if (!existingCard) {
        throw new Error('البطاقة غير موجودة');
      }

      const updatedCard = {
        ...existingCard,
        ...updates,
        updatedAt: new Date().toISOString(),
      };

      // Call API
      const response = await mockUpdateCardAPI(cardId, updates);

      if (response.success && response.data) {
        // Update state
        set(state => ({
          cards: state.cards.map(card =>
            card.id === cardId ? updatedCard : card
          ),
          selectedCard: state.selectedCard?.id === cardId ? updatedCard : state.selectedCard,
          isUpdating: false,
        }));

        // Save to storage
        await get().syncCardsToStorage();

        return true;
      } else {
        throw new Error(response.error || 'فشل في تحديث البطاقة');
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

  deleteCard: async (cardId: string) => {
    try {
      set({ isDeleting: true, deleteError: null, error: null });

      // Call API
      const response = await mockDeleteCardAPI(cardId);

      if (response.success) {
        // Update state
        set(state => ({
          cards: state.cards.filter(card => card.id !== cardId),
          selectedCard: state.selectedCard?.id === cardId ? null : state.selectedCard,
          isDeleting: false,
        }));

        // Save to storage
        await get().syncCardsToStorage();

        return true;
      } else {
        throw new Error(response.error || 'فشل في حذف البطاقة');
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

  duplicateCard: async (cardId: string) => {
    try {
      const existingCard = get().cards.find(card => card.id === cardId);
      if (!existingCard) {
        throw new Error('البطاقة غير موجودة');
      }

      const duplicatedCard = {
        ...existingCard,
        name: `${existingCard.name} - نسخة`,
        slug: generateSlug(`${existingCard.name} - نسخة`),
        views: 0,
        uniqueViews: 0,
        lastViewedAt: undefined,
        analytics: {
          views: [],
          interactions: [],
          shares: [],
          qrScans: [],
        },
      };

      return await get().createCard(duplicatedCard);
    } catch (error) {
      console.error('Duplicate card error:', error);
      return null;
    }
  },

  publishCard: async (cardId: string) => {
    try {
      set({ isPublishing: true, error: null });

      const response = await mockPublishCardAPI(cardId);

      if (response.success) {
        set(state => ({
          cards: state.cards.map(card =>
            card.id === cardId ? { ...card, isActive: true, isPublic: true } : card
          ),
          isPublishing: false,
        }));

        await get().syncCardsToStorage();
        return true;
      } else {
        throw new Error('فشل في نشر البطاقة');
      }
    } catch (error) {
      set({ error: 'فشل في نشر البطاقة', isPublishing: false });
      return false;
    }
  },

  unpublishCard: async (cardId: string) => {
    try {
      const response = await mockUnpublishCardAPI(cardId);

      if (response.success) {
        set(state => ({
          cards: state.cards.map(card =>
            card.id === cardId ? { ...card, isActive: false, isPublic: false } : card
          ),
        }));

        await get().syncCardsToStorage();
        return true;
      } else {
        throw new Error('فشل في إلغاء نشر البطاقة');
      }
    } catch (error) {
      set({ error: 'فشل في إلغاء نشر البطاقة' });
      return false;
    }
  },

  toggleCardStatus: async (cardId: string) => {
    const card = get().cards.find(c => c.id === cardId);
    if (!card) return false;

    return card.isActive
      ? await get().unpublishCard(cardId)
      : await get().publishCard(cardId);
  },

  archiveCard: async (cardId: string) => {
    return await get().updateCard(cardId, { isDeleted: true });
  },

  restoreCard: async (cardId: string) => {
    return await get().updateCard(cardId, { isDeleted: false });
  },

  // Bulk Operations
  bulkDeleteCards: async (cardIds: string[]) => {
    try {
      set({ isDeleting: true, error: null });

      const response = await mockBulkDeleteCardsAPI(cardIds);

      if (response.success) {
        set(state => ({
          cards: state.cards.filter(card => !cardIds.includes(card.id)),
          isDeleting: false,
        }));

        await get().syncCardsToStorage();
        return true;
      } else {
        throw new Error('فشل في حذف البطاقات');
      }
    } catch (error) {
      set({ error: 'فشل في حذف البطاقات', isDeleting: false });
      return false;
    }
  },

  bulkPublishCards: async (cardIds: string[]) => {
    try {
      const response = await mockBulkPublishCardsAPI(cardIds);

      if (response.success) {
        set(state => ({
          cards: state.cards.map(card =>
            cardIds.includes(card.id)
              ? { ...card, isActive: true, isPublic: true }
              : card
          ),
        }));

        await get().syncCardsToStorage();
        return true;
      } else {
        throw new Error('فشل في نشر البطاقات');
      }
    } catch (error) {
      set({ error: 'فشل في نشر البطاقات' });
      return false;
    }
  },

  bulkUnpublishCards: async (cardIds: string[]) => {
    try {
      const response = await mockBulkUnpublishCardsAPI(cardIds);

      if (response.success) {
        set(state => ({
          cards: state.cards.map(card =>
            cardIds.includes(card.id)
              ? { ...card, isActive: false, isPublic: false }
              : card
          ),
        }));

        await get().syncCardsToStorage();
        return true;
      } else {
        throw new Error('فشل في إلغاء نشر البطاقات');
      }
    } catch (error) {
      set({ error: 'فشل في إلغاء نشر البطاقات' });
      return false;
    }
  },

  // Data Loading
  loadUserCards: async (refresh = false) => {
    try {
      set({ isLoading: true, error: null });

      if (!refresh) {
        // Try loading from storage first
        await get().loadCardsFromStorage();
      }

      // Load from API
      const response = await mockLoadUserCardsAPI();

      if (response.success && response.data) {
        set({
          cards: response.data.data,
          currentPage: response.data.page,
          totalPages: response.data.totalPages,
          hasMore: response.data.hasMore,
          isLoading: false,
        });

        // Save to storage
        await get().syncCardsToStorage();
        return true;
      } else {
        throw new Error('فشل في تحميل البطاقات');
      }
    } catch (error) {
      set({ error: 'فشل في تحميل البطاقات', isLoading: false });
      return false;
    }
  },

  loadMoreCards: async () => {
    try {
      const { currentPage, hasMore, isLoading } = get();

      if (!hasMore || isLoading) return false;

      set({ isLoading: true });

      const response = await mockLoadUserCardsAPI(currentPage + 1);

      if (response.success && response.data) {
        set(state => ({
          cards: [...state.cards, ...response.data.data],
          currentPage: response.data.page,
          totalPages: response.data.totalPages,
          hasMore: response.data.hasMore,
          isLoading: false,
        }));

        return true;
      } else {
        throw new Error('فشل في تحميل المزيد من البطاقات');
      }
    } catch (error) {
      set({ error: 'فشل في تحميل المزيد من البطاقات', isLoading: false });
      return false;
    }
  },

  loadCardById: async (cardId: string) => {
    try {
      // Check local state first
      const existingCard = get().cards.find(card => card.id === cardId);
      if (existingCard) {
        return existingCard;
      }

      // Load from API
      const response = await mockLoadCardByIdAPI(cardId);

      if (response.success && response.data) {
        const card = response.data;

        // Add to state
        set(state => ({
          cards: [...state.cards, card],
        }));

        return card;
      } else {
        throw new Error('البطاقة غير موجودة');
      }
    } catch (error) {
      console.error('Load card by ID error:', error);
      return null;
    }
  },

  loadCardBySlug: async (slug: string) => {
    try {
      // Check local state first
      const existingCard = get().cards.find(card => card.slug === slug);
      if (existingCard) {
        return existingCard;
      }

      // Load from API
      const response = await mockLoadCardBySlugAPI(slug);

      if (response.success && response.data) {
        return response.data;
      } else {
        throw new Error('البطاقة غير موجودة');
      }
    } catch (error) {
      console.error('Load card by slug error:', error);
      return null;
    }
  },

  // Templates
  loadTemplates: async () => {
    try {
      set({ isFetchingTemplates: true, error: null });

      const response = await mockLoadTemplatesAPI();

      if (response.success && response.data) {
        set({
          templates: response.data,
          isFetchingTemplates: false,
        });

        // Save to storage
        await AsyncStorage.setItem(STORAGE_KEYS.TEMPLATES, JSON.stringify(response.data));
        return true;
      } else {
        throw new Error('فشل في تحميل القوالب');
      }
    } catch (error) {
      set({ error: 'فشل في تحميل القوالب', isFetchingTemplates: false });
      return false;
    }
  },

  selectTemplate: (template: CardTemplate) => {
    set({ selectedTemplate: template });
  },

  createCustomTemplate: async (templateData: Partial<CardTemplate>) => {
    try {
      const response = await mockCreateTemplateAPI(templateData);

      if (response.success && response.data) {
        set(state => ({
          templates: [...state.templates, response.data],
        }));

        return response.data;
      } else {
        throw new Error('فشل في إنشاء القالب المخصص');
      }
    } catch (error) {
      console.error('Create custom template error:', error);
      return null;
    }
  },

  // Search & Filter
  searchCards: (query: string) => {
    set({ searchQuery: query });
  },

  setFilterTags: (tags: string[]) => {
    set({ filterTags: tags });
  },

  setSortBy: (field: 'name' | 'date' | 'views' | 'interactions') => {
    set({ sortBy: field });
  },

  setSortOrder: (order: 'asc' | 'desc') => {
    set({ sortOrder: order });
  },

  toggleShowInactive: () => {
    set(state => ({ showInactive: !state.showInactive }));
  },

  clearFilters: () => {
    set({
      searchQuery: '',
      filterTags: [],
      sortBy: 'date',
      sortOrder: 'desc',
      showInactive: false,
    });
  },

  // Analytics
  loadCardAnalytics: async (cardId: string) => {
    try {
      const response = await mockLoadCardAnalyticsAPI(cardId);

      if (response.success && response.data) {
        set(state => ({
          analytics: {
            ...state.analytics,
            [cardId]: response.data,
          },
        }));

        return true;
      }

      return false;
    } catch (error) {
      console.error('Load card analytics error:', error);
      return false;
    }
  },

  loadOverallAnalytics: async () => {
    try {
      const response = await mockLoadOverallAnalyticsAPI();

      if (response.success && response.data) {
        set({ overallStats: response.data });
        return true;
      }

      return false;
    } catch (error) {
      console.error('Load overall analytics error:', error);
      return false;
    }
  },

  trackCardView: async (cardId: string, viewData: Partial<ViewAnalytics>) => {
    try {
      const response = await mockTrackCardViewAPI(cardId, viewData);

      if (response.success) {
        // Update local card views
        set(state => ({
          cards: state.cards.map(card =>
            card.id === cardId
              ? {
                  ...card,
                  views: card.views + 1,
                  lastViewedAt: new Date().toISOString(),
                }
              : card
          ),
        }));

        return true;
      }

      return false;
    } catch (error) {
      console.error('Track card view error:', error);
      return false;
    }
  },

  trackCardInteraction: async (cardId: string, interactionData: Partial<InteractionAnalytics>) => {
    try {
      const response = await mockTrackCardInteractionAPI(cardId, interactionData);
      return response.success;
    } catch (error) {
      console.error('Track card interaction error:', error);
      return false;
    }
  },

  // Customization
  updateCardCustomization: async (cardId: string, customization: Partial<CardCustomization>) => {
    const card = get().cards.find(c => c.id === cardId);
    if (!card) return false;

    const updatedCustomization = { ...card.customization, ...customization };
    return await get().updateCard(cardId, { customization: updatedCustomization });
  },

  resetCardCustomization: async (cardId: string) => {
    return await get().updateCard(cardId, { customization: defaultCustomization });
  },

  previewCustomization: (cardId: string, customization: CardCustomization) => {
    // This would be used for real-time preview without saving
    set(state => ({
      previewCard: state.cards.find(card => card.id === cardId) || null,
    }));
  },

  // Contact Info Management
  addContactInfo: async (cardId: string, contactInfo: ContactInfo) => {
    const card = get().cards.find(c => c.id === cardId);
    if (!card) return false;

    const updatedContactInfo = [...card.contactInfo, contactInfo];
    return await get().updateCard(cardId, { contactInfo: updatedContactInfo });
  },

  updateContactInfo: async (cardId: string, contactInfoId: string, updates: Partial<ContactInfo>) => {
    const card = get().cards.find(c => c.id === cardId);
    if (!card) return false;

    const updatedContactInfo = card.contactInfo.map(info =>
      info.type === contactInfoId ? { ...info, ...updates } : info
    );
    return await get().updateCard(cardId, { contactInfo: updatedContactInfo });
  },

  removeContactInfo: async (cardId: string, contactInfoId: string) => {
    const card = get().cards.find(c => c.id === cardId);
    if (!card) return false;

    const updatedContactInfo = card.contactInfo.filter(info => info.type !== contactInfoId);
    return await get().updateCard(cardId, { contactInfo: updatedContactInfo });
  },

  reorderContactInfo: async (cardId: string, contactInfoIds: string[]) => {
    const card = get().cards.find(c => c.id === cardId);
    if (!card) return false;

    // Reorder based on provided IDs array
    const reorderedContactInfo = contactInfoIds.map(id =>
      card.contactInfo.find(info => info.type === id)!
    ).filter(Boolean);

    return await get().updateCard(cardId, { contactInfo: reorderedContactInfo });
  },

  // Social Links Management
  addSocialLink: async (cardId: string, socialLink: SocialLink) => {
    const card = get().cards.find(c => c.id === cardId);
    if (!card) return false;

    const updatedSocialLinks = [...card.socialLinks, socialLink];
    return await get().updateCard(cardId, { socialLinks: updatedSocialLinks });
  },

  updateSocialLink: async (cardId: string, platform: string, updates: Partial<SocialLink>) => {
    const card = get().cards.find(c => c.id === cardId);
    if (!card) return false;

    const updatedSocialLinks = card.socialLinks.map(link =>
      link.platform === platform ? { ...link, ...updates } : link
    );
    return await get().updateCard(cardId, { socialLinks: updatedSocialLinks });
  },

  removeSocialLink: async (cardId: string, platform: string) => {
    const card = get().cards.find(c => c.id === cardId);
    if (!card) return false;

    const updatedSocialLinks = card.socialLinks.filter(link => link.platform !== platform);
    return await get().updateCard(cardId, { socialLinks: updatedSocialLinks });
  },

  // Sharing
  generateShareUrl: async (cardId: string) => {
    try {
      set({ isGeneratingShareUrl: true });

      const response = await mockGenerateShareUrlAPI(cardId);

      if (response.success && response.data) {
        set({
          shareUrl: response.data.url,
          isGeneratingShareUrl: false,
        });

        return response.data.url;
      }

      return null;
    } catch (error) {
      set({ isGeneratingShareUrl: false });
      return null;
    }
  },

  getCardQRCode: async (cardId: string) => {
    try {
      const response = await mockGetCardQRCodeAPI(cardId);

      if (response.success && response.data) {
        return response.data.qrCodeUrl;
      }

      return null;
    } catch (error) {
      console.error('Get card QR code error:', error);
      return null;
    }
  },

  exportCard: async (cardId: string, format: 'pdf' | 'image' | 'vcard') => {
    try {
      const response = await mockExportCardAPI(cardId, format);

      if (response.success && response.data) {
        return response.data.downloadUrl;
      }

      return null;
    } catch (error) {
      console.error('Export card error:', error);
      return null;
    }
  },

  // Draft Management
  saveDraft: async (cardData: Partial<Card>) => {
    try {
      set({ draftCard: cardData });
      await AsyncStorage.setItem(STORAGE_KEYS.DRAFT_CARD, JSON.stringify(cardData));
      return true;
    } catch (error) {
      console.error('Save draft error:', error);
      return false;
    }
  },

  loadDraft: async () => {
    try {
      const draftData = await AsyncStorage.getItem(STORAGE_KEYS.DRAFT_CARD);
      if (draftData) {
        const draft = JSON.parse(draftData);
        set({ draftCard: draft });
        return draft;
      }
      return null;
    } catch (error) {
      console.error('Load draft error:', error);
      return null;
    }
  },

  clearDraft: async () => {
    try {
      set({ draftCard: null });
      await AsyncStorage.removeItem(STORAGE_KEYS.DRAFT_CARD);
      return true;
    } catch (error) {
      console.error('Clear draft error:', error);
      return false;
    }
  },

  // UI State Management
  setSelectedCard: (card: Card | null) => {
    set({ selectedCard: card });
  },

  setPreviewCard: (card: Card | null) => {
    set({ previewCard: card });
  },

  togglePreviewVisibility: () => {
    set(state => ({ isPreviewVisible: !state.isPreviewVisible }));
  },

  setViewMode: (mode: 'grid' | 'list') => {
    set({ viewMode: mode });
  },

  // Storage Management
  syncCardsToStorage: async () => {
    try {
      const { cards } = get();
      await AsyncStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify(cards));
      return true;
    } catch (error) {
      console.error('Sync cards to storage error:', error);
      return false;
    }
  },

  loadCardsFromStorage: async () => {
    try {
      const cardsData = await AsyncStorage.getItem(STORAGE_KEYS.CARDS);
      if (cardsData) {
        const cards = JSON.parse(cardsData);
        set({ cards });
      }
      return true;
    } catch (error) {
      console.error('Load cards from storage error:', error);
      return false;
    }
  },

  // Utilities
  clearError: () => set({ error: null }),
  clearCreateError: () => set({ createError: null }),
  clearUpdateError: () => set({ updateError: null }),
  clearDeleteError: () => set({ deleteError: null }),

  resetState: () => {
    set({
      cards: [],
      selectedCard: null,
      draftCard: null,
      templates: [],
      selectedTemplate: null,
      isLoading: false,
      isCreating: false,
      isUpdating: false,
      isDeleting: false,
      isPublishing: false,
      isFetchingTemplates: false,
      isGeneratingPreview: false,
      searchQuery: '',
      filterTags: [],
      sortBy: 'date',
      sortOrder: 'desc',
      showInactive: false,
      analytics: {},
      overallStats: {
        totalViews: 0,
        totalUniqueViews: 0,
        totalInteractions: 0,
        averageViewTime: 0,
        topPerformingCard: null,
        growthRate: 0,
      },
      viewMode: 'grid',
      previewCard: null,
      isPreviewVisible: false,
      error: null,
      createError: null,
      updateError: null,
      deleteError: null,
      currentPage: 1,
      totalPages: 1,
      hasMore: false,
      shareUrl: null,
      isGeneratingShareUrl: false,
    });
  },
});

// Utility Functions
const generateCardId = (): string => {
  return 'card_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
};

const generateSlug = (name: string): string => {
  return name
    .toLowerCase()
    .replace(/[^\w ]+/g, '')
    .replace(/ +/g, '-')
    .replace(/^-+|-+$/g, '') + '-' + Date.now();
};

// Mock API Functions (replace with real API calls)
const mockCreateCardAPI = async (card: Card): Promise<ApiResponse<Card>> => {
  await new Promise(resolve => setTimeout(resolve, 1500));
  return { success: true, data: card };
};

const mockUpdateCardAPI = async (cardId: string, updates: Partial<Card>): Promise<ApiResponse<Card>> => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  return { success: true, data: updates as Card };
};

const mockDeleteCardAPI = async (cardId: string): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  return { success: true, data: undefined };
};

const mockLoadUserCardsAPI = async (page = 1): Promise<ApiResponse<PaginatedResponse<Card>>> => {
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Mock cards data
  const mockCards: Card[] = [
    {
      id: 'card_1',
      userId: 'user_1',
      name: 'بطاقة أحمد محمد',
      title: 'مطور تطبيقات محمول',
      company: 'مزيون',
      position: 'Senior Developer',
      email: 'ahmed@mazyone.com',
      phone: '+966501234567',
      website: 'https://mazyone.com',
      bio: 'مطور تطبيقات محمول متخصص في React Native و Flutter',
      avatar: 'https://example.com/avatar1.jpg',
      coverImage: null,
      template: defaultTemplate,
      customization: defaultCustomization,
      socialLinks: [
        { platform: 'linkedin', url: 'https://linkedin.com/in/ahmed', isActive: true },
        { platform: 'twitter', url: 'https://twitter.com/ahmed', isActive: true },
      ],
      contactInfo: [
        { type: 'email', label: 'البريد الإلكتروني', value: 'ahmed@mazyone.com', isVisible: true, isPrimary: true },
        { type: 'phone', label: 'الهاتف', value: '+966501234567', isVisible: true, isPrimary: false },
      ],
      isActive: true,
      isPublic: true,
      views: 1250,
      uniqueViews: 890,
      lastViewedAt: '2024-12-15T10:30:00Z',
      slug: 'ahmed-mohammed-card',
      tags: ['تقنية', 'برمجة', 'تطبيقات'],
      analytics: {
        views: [],
        interactions: [],
        shares: [],
        qrScans: [],
      },
      createdAt: '2024-01-15T10:00:00Z',
      updatedAt: '2024-12-15T08:00:00Z',
    },
    // Add more mock cards...
  ];

  return {
    success: true,
    data: {
      data: mockCards,
      total: mockCards.length,
      page,
      limit: 10,
      totalPages: 1,
      hasMore: false,
    },
  };
};

const mockLoadCardByIdAPI = async (cardId: string): Promise<ApiResponse<Card>> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  return { success: false, error: 'البطاقة غير موجودة' };
};

const mockLoadCardBySlugAPI = async (slug: string): Promise<ApiResponse<Card>> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  return { success: false, error: 'البطاقة غير موجودة' };
};

const mockLoadTemplatesAPI = async (): Promise<ApiResponse<CardTemplate[]>> => {
  await new Promise(resolve => setTimeout(resolve, 1000));

  const mockTemplates: CardTemplate[] = [
    defaultTemplate,
    {
      id: 'classic',
      name: 'Classic',
      category: 'Traditional',
      preview: 'classic_preview.png',
      isPremium: false,
      layout: {
        type: 'classic',
        orientation: 'portrait',
        sections: [
          { id: 'header', type: 'header', position: 1, isVisible: true, settings: {} },
          { id: 'contact', type: 'contact', position: 2, isVisible: true, settings: {} },
        ],
      },
    },
    // Add more templates...
  ];

  return { success: true, data: mockTemplates };
};

const mockCreateTemplateAPI = async (templateData: Partial<CardTemplate>): Promise<ApiResponse<CardTemplate>> => {
  await new Promise(resolve => setTimeout(resolve, 1000));

  const newTemplate: CardTemplate = {
    id: 'custom_' + Date.now(),
    name: templateData.name || 'قالب مخصص',
    category: 'Custom',
    preview: 'custom_preview.png',
    isPremium: true,
    layout: templateData.layout || defaultTemplate.layout,
  };

  return { success: true, data: newTemplate };
};

const mockPublishCardAPI = async (cardId: string): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  return { success: true, data: undefined };
};

const mockUnpublishCardAPI = async (cardId: string): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  return { success: true, data: undefined };
};

const mockBulkDeleteCardsAPI = async (cardIds: string[]): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 1500));
  return { success: true, data: undefined };
};

const mockBulkPublishCardsAPI = async (cardIds: string[]): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  return { success: true, data: undefined };
};

const mockBulkUnpublishCardsAPI = async (cardIds: string[]): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  return { success: true, data: undefined };
};

const mockLoadCardAnalyticsAPI = async (cardId: string): Promise<ApiResponse<CardAnalytics>> => {
  await new Promise(resolve => setTimeout(resolve, 800));

  const mockAnalytics: CardAnalytics = {
    views: [
      { date: '2024-12-15', views: 45, uniqueViews: 38, deviceType: 'mobile' },
      { date: '2024-12-14', views: 32, uniqueViews: 28, deviceType: 'desktop' },
    ],
    interactions: [
      { date: '2024-12-15', type: 'call', count: 5, deviceType: 'mobile' },
      { date: '2024-12-15', type: 'email', count: 8, deviceType: 'mobile' },
    ],
    shares: [
      { date: '2024-12-15', platform: 'whatsapp', count: 3, deviceType: 'mobile' },
    ],
    qrScans: [
      { date: '2024-12-15', qrId: 'qr_1', scans: 12, uniqueScans: 10, deviceType: 'mobile' },
    ],
  };

  return { success: true, data: mockAnalytics };
};

const mockLoadOverallAnalyticsAPI = async (): Promise<ApiResponse<any>> => {
  await new Promise(resolve => setTimeout(resolve, 1000));

  const mockStats = {
    totalViews: 5420,
    totalUniqueViews: 3890,
    totalInteractions: 892,
    averageViewTime: 45.5,
    topPerformingCard: 'card_1',
    growthRate: 15.8,
  };

  return { success: true, data: mockStats };
};

const mockTrackCardViewAPI = async (cardId: string, viewData: Partial<ViewAnalytics>): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 200));
  return { success: true, data: undefined };
};

const mockTrackCardInteractionAPI = async (cardId: string, interactionData: Partial<InteractionAnalytics>): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 200));
  return { success: true, data: undefined };
};

const mockGenerateShareUrlAPI = async (cardId: string): Promise<ApiResponse<{ url: string }>> => {
  await new Promise(resolve => setTimeout(resolve, 1000));

  return {
    success: true,
    data: {
      url: `https://mazyone.com/card/${cardId}`,
    },
  };
};

const mockGetCardQRCodeAPI = async (cardId: string): Promise<ApiResponse<{ qrCodeUrl: string }>> => {
  await new Promise(resolve => setTimeout(resolve, 800));

  return {
    success: true,
    data: {
      qrCodeUrl: `https://api.mazyone.com/qr/${cardId}.png`,
    },
  };
};

const mockExportCardAPI = async (cardId: string, format: string): Promise<ApiResponse<{ downloadUrl: string }>> => {
  await new Promise(resolve => setTimeout(resolve, 2000));

  return {
    success: true,
    data: {
      downloadUrl: `https://api.mazyone.com/export/${cardId}.${format}`,
    },
  };
};
