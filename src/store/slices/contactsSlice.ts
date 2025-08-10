import { StateCreator } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Contact,
  ContactSource,
  CustomField,
  SocialLink,
  Address,
  ApiResponse,
  PaginatedResponse,
} from '../../types';

// Storage Keys
const STORAGE_KEYS = {
  CONTACTS: 'user_contacts',
  CONTACT_GROUPS: 'contact_groups',
  CONTACT_TAGS: 'contact_tags',
  CONTACT_SETTINGS: 'contact_settings',
  IMPORTED_CONTACTS: 'imported_contacts',
  EXPORT_HISTORY: 'export_history',
} as const;

// Contact Group Interface
interface ContactGroup {
  id: string;
  name: string;
  color: string;
  contactIds: string[];
  createdAt: string;
  updatedAt: string;
}

// Contact Settings Interface
interface ContactSettings {
  autoSync: boolean;
  duplicateDetection: boolean;
  defaultView: 'grid' | 'list' | 'cards';
  sortBy: 'name' | 'date' | 'interaction' | 'company';
  sortOrder: 'asc' | 'desc';
  showAvatars: boolean;
  compactView: boolean;
  notifications: {
    newContacts: boolean;
    duplicates: boolean;
    birthdays: boolean;
    anniversaries: boolean;
  };
}

// Contacts State Interface
export interface ContactsState {
  // Contacts Data
  contacts: Contact[];
  selectedContacts: string[];
  selectedContact: Contact | null;
  recentContacts: Contact[];
  favoriteContacts: Contact[];

  // Groups & Organization
  groups: ContactGroup[];
  selectedGroup: ContactGroup | null;
  availableTags: string[];

  // Loading States
  isLoading: boolean;
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
  isImporting: boolean;
  isExporting: boolean;
  isSyncing: boolean;
  isSearching: boolean;

  // Search & Filter
  searchQuery: string;
  searchResults: Contact[];
  filterTags: string[];
  filterSource: ContactSource[];
  filterGroup: string | null;
  showFavoritesOnly: boolean;
  showRecentOnly: boolean;

  // Sorting & View
  sortBy: 'name' | 'date' | 'interaction' | 'company';
  sortOrder: 'asc' | 'desc';
  viewMode: 'grid' | 'list' | 'cards';

  // Import/Export
  importProgress: number;
  exportProgress: number;
  lastImportDate: string | null;
  lastExportDate: string | null;
  duplicateContacts: Contact[];

  // Statistics
  stats: {
    totalContacts: number;
    newThisMonth: number;
    topSources: { source: ContactSource; count: number }[];
    interactionRate: number;
    favoriteCount: number;
    groupsCount: number;
    duplicatesCount: number;
  };

  // Settings
  settings: ContactSettings;

  // Error Handling
  error: string | null;
  createError: string | null;
  updateError: string | null;
  deleteError: string | null;
  importError: string | null;
  exportError: string | null;

  // Pagination
  currentPage: number;
  totalPages: number;
  hasMore: boolean;

  // UI State
  isSelectionMode: boolean;
  showContactDetails: boolean;
  activeTab: 'all' | 'favorites' | 'recent' | 'groups';
}

// Contacts Actions Interface
export interface ContactsActions {
  // CRUD Operations
  createContact: (contactData: Partial<Contact>) => Promise<Contact | null>;
  updateContact: (contactId: string, updates: Partial<Contact>) => Promise<boolean>;
  deleteContact: (contactId: string) => Promise<boolean>;
  duplicateContact: (contactId: string) => Promise<Contact | null>;

  // Bulk Operations
  bulkDeleteContacts: (contactIds: string[]) => Promise<boolean>;
  bulkUpdateContacts: (contactIds: string[], updates: Partial<Contact>) => Promise<boolean>;
  bulkAddToGroup: (contactIds: string[], groupId: string) => Promise<boolean>;
  bulkRemoveFromGroup: (contactIds: string[], groupId: string) => Promise<boolean>;
  bulkAddTags: (contactIds: string[], tags: string[]) => Promise<boolean>;
  bulkRemoveTags: (contactIds: string[], tags: string[]) => Promise<boolean>;

  // Data Loading
  loadUserContacts: (refresh?: boolean) => Promise<boolean>;
  loadMoreContacts: () => Promise<boolean>;
  loadContactById: (contactId: string) => Promise<Contact | null>;
  loadRecentContacts: () => Promise<boolean>;
  loadFavoriteContacts: () => Promise<boolean>;

  // Search & Filter
  searchContacts: (query: string) => Promise<boolean>;
  setFilterTags: (tags: string[]) => void;
  setFilterSource: (sources: ContactSource[]) => void;
  setFilterGroup: (groupId: string | null) => void;
  toggleFavoritesOnly: () => void;
  toggleRecentOnly: () => void;
  clearFilters: () => void;

  // Sorting & View
  setSortBy: (field: 'name' | 'date' | 'interaction' | 'company') => void;
  setSortOrder: (order: 'asc' | 'desc') => void;
  setViewMode: (mode: 'grid' | 'list' | 'cards') => void;

  // Favorites Management
  toggleFavorite: (contactId: string) => Promise<boolean>;
  addToFavorites: (contactId: string) => Promise<boolean>;
  removeFromFavorites: (contactId: string) => Promise<boolean>;
  clearFavorites: () => Promise<boolean>;

  // Groups Management
  createGroup: (groupData: Partial<ContactGroup>) => Promise<ContactGroup | null>;
  updateGroup: (groupId: string, updates: Partial<ContactGroup>) => Promise<boolean>;
  deleteGroup: (groupId: string) => Promise<boolean>;
  addContactToGroup: (contactId: string, groupId: string) => Promise<boolean>;
  removeContactFromGroup: (contactId: string, groupId: string) => Promise<boolean>;
  loadGroups: () => Promise<boolean>;

  // Tags Management
  addTag: (tag: string) => void;
  removeTag: (tag: string) => void;
  addTagToContact: (contactId: string, tag: string) => Promise<boolean>;
  removeTagFromContact: (contactId: string, tag: string) => Promise<boolean>;
  loadAvailableTags: () => void;

  // Custom Fields Management
  addCustomField: (contactId: string, field: CustomField) => Promise<boolean>;
  updateCustomField: (contactId: string, fieldId: string, updates: Partial<CustomField>) => Promise<boolean>;
  removeCustomField: (contactId: string, fieldId: string) => Promise<boolean>;

  // Social Links Management
  addSocialLink: (contactId: string, socialLink: SocialLink) => Promise<boolean>;
  updateSocialLink: (contactId: string, platform: string, updates: Partial<SocialLink>) => Promise<boolean>;
  removeSocialLink: (contactId: string, platform: string) => Promise<boolean>;

  // Import/Export
  importContacts: (source: 'csv' | 'vcf' | 'google' | 'apple' | 'outlook', data: any) => Promise<boolean>;
  exportContacts: (format: 'csv' | 'vcf' | 'excel', contactIds?: string[]) => Promise<string | null>;
  detectDuplicates: () => Promise<Contact[]>;
  mergeDuplicates: (primaryContactId: string, duplicateContactIds: string[]) => Promise<boolean>;
  resolveDuplicate: (contactId: string, action: 'keep' | 'merge' | 'delete') => Promise<boolean>;

  // Sync Operations
  syncWithDevice: () => Promise<boolean>;
  syncWithCloud: (provider: 'google' | 'apple' | 'outlook') => Promise<boolean>;
  enableAutoSync: () => Promise<boolean>;
  disableAutoSync: () => Promise<boolean>;

  // Interaction Tracking
  recordInteraction: (contactId: string, type: 'call' | 'email' | 'message' | 'meeting' | 'note') => Promise<boolean>;
  getContactInteractions: (contactId: string) => Promise<any[]>;
  updateLastInteraction: (contactId: string) => Promise<boolean>;

  // Statistics
  loadContactsStats: () => Promise<boolean>;
  getSourceBreakdown: () => { source: ContactSource; count: number }[];
  getTagsUsage: () => { tag: string; count: number }[];
  getInteractionStats: () => any;

  // Selection Management
  toggleSelection: (contactId: string) => void;
  selectAll: () => void;
  selectNone: () => void;
  toggleSelectionMode: () => void;
  getSelectedContacts: () => Contact[];

  // UI State Management
  setSelectedContact: (contact: Contact | null) => void;
  setSelectedGroup: (group: ContactGroup | null) => void;
  toggleContactDetails: () => void;
  setActiveTab: (tab: 'all' | 'favorites' | 'recent' | 'groups') => void;

  // Settings Management
  updateSettings: (newSettings: Partial<ContactSettings>) => Promise<boolean>;
  resetSettings: () => Promise<boolean>;

  // Storage Management
  syncContactsToStorage: () => Promise<boolean>;
  loadContactsFromStorage: () => Promise<boolean>;

  // Utilities
  clearError: () => void;
  clearCreateError: () => void;
  clearUpdateError: () => void;
  clearDeleteError: () => void;
  clearImportError: () => void;
  clearExportError: () => void;
  resetState: () => void;
}

// Combined Contacts Slice Type
export type ContactsSlice = ContactsState & ContactsActions;

// Default Settings
const defaultSettings: ContactSettings = {
  autoSync: false,
  duplicateDetection: true,
  defaultView: 'list',
  sortBy: 'name',
  sortOrder: 'asc',
  showAvatars: true,
  compactView: false,
  notifications: {
    newContacts: true,
    duplicates: true,
    birthdays: true,
    anniversaries: false,
  },
};

// Create Contacts Slice
export const createContactsSlice: StateCreator<
  ContactsSlice,
  [],
  [],
  ContactsSlice
> = (set, get) => ({
  // Initial State
  contacts: [],
  selectedContacts: [],
  selectedContact: null,
  recentContacts: [],
  favoriteContacts: [],

  groups: [],
  selectedGroup: null,
  availableTags: [],

  isLoading: false,
  isCreating: false,
  isUpdating: false,
  isDeleting: false,
  isImporting: false,
  isExporting: false,
  isSyncing: false,
  isSearching: false,

  searchQuery: '',
  searchResults: [],
  filterTags: [],
  filterSource: [],
  filterGroup: null,
  showFavoritesOnly: false,
  showRecentOnly: false,

  sortBy: 'name',
  sortOrder: 'asc',
  viewMode: 'list',

  importProgress: 0,
  exportProgress: 0,
  lastImportDate: null,
  lastExportDate: null,
  duplicateContacts: [],

  stats: {
    totalContacts: 0,
    newThisMonth: 0,
    topSources: [],
    interactionRate: 0,
    favoriteCount: 0,
    groupsCount: 0,
    duplicatesCount: 0,
  },

  settings: defaultSettings,

  error: null,
  createError: null,
  updateError: null,
  deleteError: null,
  importError: null,
  exportError: null,

  currentPage: 1,
  totalPages: 1,
  hasMore: false,

  isSelectionMode: false,
  showContactDetails: false,
  activeTab: 'all',

  // CRUD Operations
  createContact: async (contactData: Partial<Contact>) => {
    try {
      set({ isCreating: true, createError: null, error: null });

      // Generate unique ID
      const contactId = generateContactId();

      // Create new contact with defaults
      const newContact: Contact = {
        id: contactId,
        userId: 'current_user_id', // Get from auth state
        name: contactData.name || 'جهة اتصال جديدة',
        email: contactData.email || '',
        phone: contactData.phone || '',
        company: contactData.company || '',
        position: contactData.position || '',
        avatar: contactData.avatar || null,
        cardId: contactData.cardId || undefined,
        notes: contactData.notes || '',
        tags: contactData.tags || [],
        source: contactData.source || 'manual',
        lastInteraction: undefined,
        interactionCount: 0,
        isFavorite: contactData.isFavorite || false,
        customFields: contactData.customFields || [],
        socialLinks: contactData.socialLinks || [],
        address: contactData.address || undefined,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Call API
      const response = await mockCreateContactAPI(newContact);

      if (response.success && response.data) {
        const createdContact = response.data;

        // Update state
        set(state => ({
          contacts: [createdContact, ...state.contacts],
          selectedContact: createdContact,
          stats: {
            ...state.stats,
            totalContacts: state.stats.totalContacts + 1,
            newThisMonth: state.stats.newThisMonth + 1,
          },
          isCreating: false,
        }));

        // Update tags
        get().loadAvailableTags();

        // Save to storage
        await get().syncContactsToStorage();

        return createdContact;
      } else {
        throw new Error(response.error || 'فشل في إنشاء جهة الاتصال');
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

  updateContact: async (contactId: string, updates: Partial<Contact>) => {
    try {
      set({ isUpdating: true, updateError: null, error: null });

      const existingContact = get().contacts.find(contact => contact.id === contactId);
      if (!existingContact) {
        throw new Error('جهة الاتصال غير موجودة');
      }

      const updatedContact = {
        ...existingContact,
        ...updates,
        updatedAt: new Date().toISOString(),
      };

      // Call API
      const response = await mockUpdateContactAPI(contactId, updates);

      if (response.success) {
        // Update state
        set(state => ({
          contacts: state.contacts.map(contact =>
            contact.id === contactId ? updatedContact : contact
          ),
          selectedContact: state.selectedContact?.id === contactId ? updatedContact : state.selectedContact,
          isUpdating: false,
        }));

        // Update tags if changed
        if (updates.tags) {
          get().loadAvailableTags();
        }

        // Save to storage
        await get().syncContactsToStorage();

        return true;
      } else {
        throw new Error(response.error || 'فشل في تحديث جهة الاتصال');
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

  deleteContact: async (contactId: string) => {
    try {
      set({ isDeleting: true, deleteError: null, error: null });

      // Call API
      const response = await mockDeleteContactAPI(contactId);

      if (response.success) {
        // Update state
        set(state => ({
          contacts: state.contacts.filter(contact => contact.id !== contactId),
          selectedContact: state.selectedContact?.id === contactId ? null : state.selectedContact,
          selectedContacts: state.selectedContacts.filter(id => id !== contactId),
          stats: {
            ...state.stats,
            totalContacts: Math.max(0, state.stats.totalContacts - 1),
          },
          isDeleting: false,
        }));

        // Update related data
        get().loadAvailableTags();

        // Save to storage
        await get().syncContactsToStorage();

        return true;
      } else {
        throw new Error(response.error || 'فشل في حذف جهة الاتصال');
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

  duplicateContact: async (contactId: string) => {
    try {
      const existingContact = get().contacts.find(contact => contact.id === contactId);
      if (!existingContact) {
        throw new Error('جهة الاتصال غير موجودة');
      }

      const duplicatedContact = {
        ...existingContact,
        name: `${existingContact.name} - نسخة`,
        interactionCount: 0,
        lastInteraction: undefined,
        isFavorite: false,
      };

      return await get().createContact(duplicatedContact);
    } catch (error) {
      console.error('Duplicate contact error:', error);
      return null;
    }
  },

  // Bulk Operations
  bulkDeleteContacts: async (contactIds: string[]) => {
    try {
      set({ isDeleting: true, error: null });

      const response = await mockBulkDeleteContactsAPI(contactIds);

      if (response.success) {
        set(state => ({
          contacts: state.contacts.filter(contact => !contactIds.includes(contact.id)),
          selectedContacts: [],
          stats: {
            ...state.stats,
            totalContacts: Math.max(0, state.stats.totalContacts - contactIds.length),
          },
          isDeleting: false,
        }));

        await get().syncContactsToStorage();
        return true;
      } else {
        throw new Error('فشل في حذف جهات الاتصال');
      }
    } catch (error) {
      set({ error: 'فشل في حذف جهات الاتصال', isDeleting: false });
      return false;
    }
  },

  bulkUpdateContacts: async (contactIds: string[], updates: Partial<Contact>) => {
    try {
      set({ isUpdating: true, error: null });

      const response = await mockBulkUpdateContactsAPI(contactIds, updates);

      if (response.success) {
        set(state => ({
          contacts: state.contacts.map(contact =>
            contactIds.includes(contact.id)
              ? { ...contact, ...updates, updatedAt: new Date().toISOString() }
              : contact
          ),
          isUpdating: false,
        }));

        await get().syncContactsToStorage();
        return true;
      } else {
        throw new Error('فشل في تحديث جهات الاتصال');
      }
    } catch (error) {
      set({ error: 'فشل في تحديث جهات الاتصال', isUpdating: false });
      return false;
    }
  },

  bulkAddToGroup: async (contactIds: string[], groupId: string) => {
    try {
      const response = await mockBulkAddToGroupAPI(contactIds, groupId);

      if (response.success) {
        set(state => ({
          groups: state.groups.map(group =>
            group.id === groupId
              ? { ...group, contactIds: [...new Set([...group.contactIds, ...contactIds])] }
              : group
          ),
        }));

        return true;
      }
      return false;
    } catch (error) {
      console.error('Bulk add to group error:', error);
      return false;
    }
  },

  bulkRemoveFromGroup: async (contactIds: string[], groupId: string) => {
    try {
      const response = await mockBulkRemoveFromGroupAPI(contactIds, groupId);

      if (response.success) {
        set(state => ({
          groups: state.groups.map(group =>
            group.id === groupId
              ? { ...group, contactIds: group.contactIds.filter(id => !contactIds.includes(id)) }
              : group
          ),
        }));

        return true;
      }
      return false;
    } catch (error) {
      console.error('Bulk remove from group error:', error);
      return false;
    }
  },

  bulkAddTags: async (contactIds: string[], tags: string[]) => {
    try {
      const response = await mockBulkAddTagsAPI(contactIds, tags);

      if (response.success) {
        set(state => ({
          contacts: state.contacts.map(contact =>
            contactIds.includes(contact.id)
              ? {
                  ...contact,
                  tags: [...new Set([...contact.tags, ...tags])],
                  updatedAt: new Date().toISOString(),
                }
              : contact
          ),
        }));

        get().loadAvailableTags();
        await get().syncContactsToStorage();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Bulk add tags error:', error);
      return false;
    }
  },

  bulkRemoveTags: async (contactIds: string[], tags: string[]) => {
    try {
      const response = await mockBulkRemoveTagsAPI(contactIds, tags);

      if (response.success) {
        set(state => ({
          contacts: state.contacts.map(contact =>
            contactIds.includes(contact.id)
              ? {
                  ...contact,
                  tags: contact.tags.filter(tag => !tags.includes(tag)),
                  updatedAt: new Date().toISOString(),
                }
              : contact
          ),
        }));

        get().loadAvailableTags();
        await get().syncContactsToStorage();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Bulk remove tags error:', error);
      return false;
    }
  },

  // Data Loading
  loadUserContacts: async (refresh = false) => {
    try {
      set({ isLoading: true, error: null });

      if (!refresh) {
        // Try loading from storage first
        await get().loadContactsFromStorage();
      }

      // Load from API
      const response = await mockLoadUserContactsAPI();

      if (response.success && response.data) {
        set({
          contacts: response.data.data,
          currentPage: response.data.page,
          totalPages: response.data.totalPages,
          hasMore: response.data.hasMore,
          isLoading: false,
        });

        // Load related data
        await Promise.all([
          get().loadContactsStats(),
          get().loadGroups(),
        ]);

        get().loadAvailableTags();

        // Save to storage
        await get().syncContactsToStorage();
        return true;
      } else {
        throw new Error('فشل في تحميل جهات الاتصال');
      }
    } catch (error) {
      set({ error: 'فشل في تحميل جهات الاتصال', isLoading: false });
      return false;
    }
  },

  loadMoreContacts: async () => {
    try {
      const { currentPage, hasMore, isLoading } = get();

      if (!hasMore || isLoading) return false;

      set({ isLoading: true });

      const response = await mockLoadUserContactsAPI(currentPage + 1);

      if (response.success && response.data) {
        set(state => ({
          contacts: [...state.contacts, ...response.data.data],
          currentPage: response.data.page,
          totalPages: response.data.totalPages,
          hasMore: response.data.hasMore,
          isLoading: false,
        }));

        return true;
      } else {
        throw new Error('فشل في تحميل المزيد من جهات الاتصال');
      }
    } catch (error) {
      set({ error: 'فشل في تحميل المزيد من جهات الاتصال', isLoading: false });
      return false;
    }
  },

  loadContactById: async (contactId: string) => {
    try {
      // Check local state first
      const existingContact = get().contacts.find(contact => contact.id === contactId);
      if (existingContact) {
        return existingContact;
      }

      // Load from API
      const response = await mockLoadContactByIdAPI(contactId);

      if (response.success && response.data) {
        const contact = response.data;

        // Add to state
        set(state => ({
          contacts: [...state.contacts, contact],
        }));

        return contact;
      } else {
        throw new Error('جهة الاتصال غير موجودة');
      }
    } catch (error) {
      console.error('Load contact by ID error:', error);
      return null;
    }
  },

  loadRecentContacts: async () => {
    try {
      const response = await mockLoadRecentContactsAPI();

      if (response.success && response.data) {
        set({ recentContacts: response.data });
        return true;
      }
      return false;
    } catch (error) {
      console.error('Load recent contacts error:', error);
      return false;
    }
  },

  loadFavoriteContacts: async () => {
    try {
      const response = await mockLoadFavoriteContactsAPI();

      if (response.success && response.data) {
        set({ favoriteContacts: response.data });
        return true;
      }
      return false;
    } catch (error) {
      console.error('Load favorite contacts error:', error);
      return false;
    }
  },

  // Search & Filter
  searchContacts: async (query: string) => {
    try {
      set({ isSearching: true, searchQuery: query });

      if (!query.trim()) {
        set({ searchResults: [], isSearching: false });
        return true;
      }

      const response = await mockSearchContactsAPI(query);

      if (response.success && response.data) {
        set({
          searchResults: response.data,
          isSearching: false,
        });
        return true;
      }

      set({ isSearching: false });
      return false;
    } catch (error) {
      set({ isSearching: false });
      console.error('Search contacts error:', error);
      return false;
    }
  },

  setFilterTags: (tags: string[]) => {
    set({ filterTags: tags });
  },

  setFilterSource: (sources: ContactSource[]) => {
    set({ filterSource: sources });
  },

  setFilterGroup: (groupId: string | null) => {
    set({ filterGroup: groupId });
  },

  toggleFavoritesOnly: () => {
    set(state => ({ showFavoritesOnly: !state.showFavoritesOnly }));
  },

  toggleRecentOnly: () => {
    set(state => ({ showRecentOnly: !state.showRecentOnly }));
  },

  clearFilters: () => {
    set({
      searchQuery: '',
      searchResults: [],
      filterTags: [],
      filterSource: [],
      filterGroup: null,
      showFavoritesOnly: false,
      showRecentOnly: false,
    });
  },

  // Sorting & View
  setSortBy: (field: 'name' | 'date' | 'interaction' | 'company') => {
    set({ sortBy: field });
  },

  setSortOrder: (order: 'asc' | 'desc') => {
    set({ sortOrder: order });
  },

  setViewMode: (mode: 'grid' | 'list' | 'cards') => {
    set({ viewMode: mode });
  },

  // Favorites Management
  toggleFavorite: async (contactId: string) => {
    const contact = get().contacts.find(c => c.id === contactId);
    if (!contact) return false;

    return contact.isFavorite
      ? await get().removeFromFavorites(contactId)
      : await get().addToFavorites(contactId);
  },

  addToFavorites: async (contactId: string) => {
    try {
      const response = await mockToggleFavoriteAPI(contactId, true);

      if (response.success) {
        set(state => ({
          contacts: state.contacts.map(contact =>
            contact.id === contactId ? { ...contact, isFavorite: true } : contact
          ),
          stats: {
            ...state.stats,
            favoriteCount: state.stats.favoriteCount + 1,
          },
        }));

        await get().syncContactsToStorage();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Add to favorites error:', error);
      return false;
    }
  },

  removeFromFavorites: async (contactId: string) => {
    try {
      const response = await mockToggleFavoriteAPI(contactId, false);

      if (response.success) {
        set(state => ({
          contacts: state.contacts.map(contact =>
            contact.id === contactId ? { ...contact, isFavorite: false } : contact
          ),
          stats: {
            ...state.stats,
            favoriteCount: Math.max(0, state.stats.favoriteCount - 1),
          },
        }));

        await get().syncContactsToStorage();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Remove from favorites error:', error);
      return false;
    }
  },

  clearFavorites: async () => {
    try {
      const response = await mockClearFavoritesAPI();

      if (response.success) {
        set(state => ({
          contacts: state.contacts.map(contact => ({ ...contact, isFavorite: false })),
          favoriteContacts: [],
          stats: {
            ...state.stats,
            favoriteCount: 0,
          },
        }));

        await get().syncContactsToStorage();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Clear favorites error:', error);
      return false;
    }
  },

  // Groups Management
  createGroup: async (groupData: Partial<ContactGroup>) => {
    try {
      const newGroup: ContactGroup = {
        id: generateGroupId(),
        name: groupData.name || 'مجموعة جديدة',
        color: groupData.color || '#006BE3',
        contactIds: groupData.contactIds || [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const response = await mockCreateGroupAPI(newGroup);

      if (response.success && response.data) {
        set(state => ({
          groups: [...state.groups, response.data],
          stats: {
            ...state.stats,
            groupsCount: state.stats.groupsCount + 1,
          },
        }));

        return response.data;
      }
      return null;
    } catch (error) {
      console.error('Create group error:', error);
      return null;
    }
  },

  updateGroup: async (groupId: string, updates: Partial<ContactGroup>) => {
    try {
      const response = await mockUpdateGroupAPI(groupId, updates);

      if (response.success) {
        set(state => ({
          groups: state.groups.map(group =>
            group.id === groupId
              ? { ...group, ...updates, updatedAt: new Date().toISOString() }
              : group
          ),
        }));

        return true;
      }
      return false;
    } catch (error) {
      console.error('Update group error:', error);
      return false;
    }
  },

  deleteGroup: async (groupId: string) => {
    try {
      const response = await mockDeleteGroupAPI(groupId);

      if (response.success) {
        set(state => ({
          groups: state.groups.filter(group => group.id !== groupId),
          selectedGroup: state.selectedGroup?.id === groupId ? null : state.selectedGroup,
          stats: {
            ...state.stats,
            groupsCount: Math.max(0, state.stats.groupsCount - 1),
          },
        }));

        return true;
      }
      return false;
    } catch (error) {
      console.error('Delete group error:', error);
      return false;
    }
  },

  addContactToGroup: async (contactId: string, groupId: string) => {
    try {
      const response = await mockAddContactToGroupAPI(contactId, groupId);

      if (response.success) {
        set(state => ({
          groups: state.groups.map(group =>
            group.id === groupId
              ? { ...group, contactIds: [...new Set([...group.contactIds, contactId])] }
              : group
          ),
        }));

        return true;
      }
      return false;
    } catch (error) {
      console.error('Add contact to group error:', error);
      return false;
    }
  },

  removeContactFromGroup: async (contactId: string, groupId: string) => {
    try {
      const response = await mockRemoveContactFromGroupAPI(contactId, groupId);

      if (response.success) {
        set(state => ({
          groups: state.groups.map(group =>
            group.id === groupId
              ? { ...group, contactIds: group.contactIds.filter(id => id !== contactId) }
              : group
          ),
        }));

        return true;
      }
      return false;
    } catch (error) {
      console.error('Remove contact from group error:', error);
      return false;
    }
  },

  loadGroups: async () => {
    try {
      const response = await mockLoadGroupsAPI();

      if (response.success && response.data) {
        set({ groups: response.data });
        return true;
      }
      return false;
    } catch (error) {
      console.error('Load groups error:', error);
      return false;
    }
  },

  // Tags Management
  addTag: (tag: string) => {
    set(state => ({
      availableTags: [...new Set([...state.availableTags, tag])],
    }));
  },

  removeTag: (tag: string) => {
    set(state => ({
      availableTags: state.availableTags.filter(t => t !== tag),
    }));
  },

  addTagToContact: async (contactId: string, tag: string) => {
    const contact = get().contacts.find(c => c.id === contactId);
    if (!contact) return false;

    const updatedTags = [...new Set([...contact.tags, tag])];
    const success = await get().updateContact(contactId, { tags: updatedTags });

    if (success) {
      get().addTag(tag);
    }

    return success;
  },

  removeTagFromContact: async (contactId: string, tag: string) => {
    const contact = get().contacts.find(c => c.id === contactId);
    if (!contact) return false;

    const updatedTags = contact.tags.filter(t => t !== tag);
    return await get().updateContact(contactId, { tags: updatedTags });
  },

  loadAvailableTags: () => {
    const { contacts } = get();
    const allTags = contacts.flatMap(contact => contact.tags);
    const uniqueTags = [...new Set(allTags)].sort();
    set({ availableTags: uniqueTags });
  },

  // Custom Fields Management
  addCustomField: async (contactId: string, field: CustomField) => {
    const contact = get().contacts.find(c => c.id === contactId);
    if (!contact) return false;

    const updatedFields = [...contact.customFields, field];
    return await get().updateContact(contactId, { customFields: updatedFields });
  },

  updateCustomField: async (contactId: string, fieldId: string, updates: Partial<CustomField>) => {
    const contact = get().contacts.find(c => c.id === contactId);
    if (!contact) return false;

    const updatedFields = contact.customFields.map(field =>
      field.id === fieldId ? { ...field, ...updates } : field
    );
    return await get().updateContact(contactId, { customFields: updatedFields });
  },

  removeCustomField: async (contactId: string, fieldId: string) => {
    const contact = get().contacts.find(c => c.id === contactId);
    if (!contact) return false;

    const updatedFields = contact.customFields.filter(field => field.id !== fieldId);
    return await get().updateContact(contactId, { customFields: updatedFields });
  },

  // Social Links Management
  addSocialLink: async (contactId: string, socialLink: SocialLink) => {
    const contact = get().contacts.find(c => c.id === contactId);
    if (!contact) return false;

    const updatedLinks = [...contact.socialLinks, socialLink];
    return await get().updateContact(contactId, { socialLinks: updatedLinks });
  },

  updateSocialLink: async (contactId: string, platform: string, updates: Partial<SocialLink>) => {
    const contact = get().contacts.find(c => c.id === contactId);
    if (!contact) return false;

    const updatedLinks = contact.socialLinks.map(link =>
      link.platform === platform ? { ...link, ...updates } : link
    );
    return await get().updateContact(contactId, { socialLinks: updatedLinks });
  },

  removeSocialLink: async (contactId: string, platform: string) => {
    const contact = get().contacts.find(c => c.id === contactId);
    if (!contact) return false;

    const updatedLinks = contact.socialLinks.filter(link => link.platform !== platform);
    return await get().updateContact(contactId, { socialLinks: updatedLinks });
  },

  // Import/Export
  importContacts: async (source: 'csv' | 'vcf' | 'google' | 'apple' | 'outlook', data: any) => {
    try {
      set({ isImporting: true, importProgress: 0, importError: null });

      // Simulate import progress
      const progressInterval = setInterval(() => {
        set(state => ({
          importProgress: Math.min(state.importProgress + 10, 90),
        }));
      }, 500);

      const response = await mockImportContactsAPI(source, data);

      clearInterval(progressInterval);

      if (response.success && response.data) {
        set(state => ({
          contacts: [...state.contacts, ...response.data.contacts],
          duplicateContacts: response.data.duplicates || [],
          stats: {
            ...state.stats,
            totalContacts: state.stats.totalContacts + response.data.contacts.length,
          },
          importProgress: 100,
          isImporting: false,
          lastImportDate: new Date().toISOString(),
        }));

        // Update related data
        get().loadAvailableTags();
        await get().syncContactsToStorage();

        return true;
      } else {
        throw new Error(response.error || 'فشل في استيراد جهات الاتصال');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'حدث خطأ غير متوقع';
      set({
        importError: errorMessage,
        isImporting: false,
        importProgress: 0,
      });
      return false;
    }
  },

  exportContacts: async (format: 'csv' | 'vcf' | 'excel', contactIds?: string[]) => {
    try {
      set({ isExporting: true, exportProgress: 0 });

      // Simulate export progress
      const progressInterval = setInterval(() => {
        set(state => ({
          exportProgress: Math.min(state.exportProgress + 15, 90),
        }));
      }, 300);

      const response = await mockExportContactsAPI(format, contactIds);

      clearInterval(progressInterval);

      if (response.success && response.data) {
        set({
          exportProgress: 100,
          isExporting: false,
          lastExportDate: new Date().toISOString(),
        });

        return response.data.downloadUrl;
      }

      set({ isExporting: false, exportProgress: 0 });
      return null;
    } catch (error) {
      set({ isExporting: false, exportProgress: 0 });
      console.error('Export contacts error:', error);
      return null;
    }
  },

  detectDuplicates: async () => {
    try {
      const response = await mockDetectDuplicatesAPI();

      if (response.success && response.data) {
        set({
          duplicateContacts: response.data,
          stats: state => ({
            ...state.stats,
            duplicatesCount: response.data.length,
          }),
        });

        return response.data;
      }
      return [];
    } catch (error) {
      console.error('Detect duplicates error:', error);
      return [];
    }
  },

  mergeDuplicates: async (primaryContactId: string, duplicateContactIds: string[]) => {
    try {
      const response = await mockMergeDuplicatesAPI(primaryContactId, duplicateContactIds);

      if (response.success && response.data) {
        set(state => ({
          contacts: state.contacts.map(contact =>
            contact.id === primaryContactId ? response.data : contact
          ).filter(contact => !duplicateContactIds.includes(contact.id)),
          duplicateContacts: state.duplicateContacts.filter(contact =>
            !duplicateContactIds.includes(contact.id)
          ),
          stats: {
            ...state.stats,
            totalContacts: state.stats.totalContacts - duplicateContactIds.length,
            duplicatesCount: Math.max(0, state.stats.duplicatesCount - duplicateContactIds.length),
          },
        }));

        await get().syncContactsToStorage();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Merge duplicates error:', error);
      return false;
    }
  },

  resolveDuplicate: async (contactId: string, action: 'keep' | 'merge' | 'delete') => {
    try {
      const response = await mockResolveDuplicateAPI(contactId, action);

      if (response.success) {
        if (action === 'delete') {
          await get().deleteContact(contactId);
        }

        set(state => ({
          duplicateContacts: state.duplicateContacts.filter(contact => contact.id !== contactId),
          stats: {
            ...state.stats,
            duplicatesCount: Math.max(0, state.stats.duplicatesCount - 1),
          },
        }));

        return true;
      }
      return false;
    } catch (error) {
      console.error('Resolve duplicate error:', error);
      return false;
    }
  },

  // Sync Operations
  syncWithDevice: async () => {
    try {
      set({ isSyncing: true });

      const response = await mockSyncWithDeviceAPI();

      if (response.success && response.data) {
        set(state => ({
          contacts: [...state.contacts, ...response.data.newContacts],
          stats: {
            ...state.stats,
            totalContacts: state.stats.totalContacts + response.data.newContacts.length,
          },
          isSyncing: false,
        }));

        await get().syncContactsToStorage();
        return true;
      }

      set({ isSyncing: false });
      return false;
    } catch (error) {
      set({ isSyncing: false });
      console.error('Sync with device error:', error);
      return false;
    }
  },

  syncWithCloud: async (provider: 'google' | 'apple' | 'outlook') => {
    try {
      set({ isSyncing: true });

      const response = await mockSyncWithCloudAPI(provider);

      if (response.success && response.data) {
        set(state => ({
          contacts: [...state.contacts, ...response.data.newContacts],
          stats: {
            ...state.stats,
            totalContacts: state.stats.totalContacts + response.data.newContacts.length,
          },
          isSyncing: false,
        }));

        await get().syncContactsToStorage();
        return true;
      }

      set({ isSyncing: false });
      return false;
    } catch (error) {
      set({ isSyncing: false });
      console.error('Sync with cloud error:', error);
      return false;
    }
  },

  enableAutoSync: async () => {
    return await get().updateSettings({ autoSync: true });
  },

  disableAutoSync: async () => {
    return await get().updateSettings({ autoSync: false });
  },

  // Interaction Tracking
  recordInteraction: async (contactId: string, type: 'call' | 'email' | 'message' | 'meeting' | 'note') => {
    try {
      const response = await mockRecordInteractionAPI(contactId, type);

      if (response.success) {
        set(state => ({
          contacts: state.contacts.map(contact =>
            contact.id === contactId
              ? {
                  ...contact,
                  interactionCount: contact.interactionCount + 1,
                  lastInteraction: new Date().toISOString(),
                }
              : contact
          ),
        }));

        await get().syncContactsToStorage();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Record interaction error:', error);
      return false;
    }
  },

  getContactInteractions: async (contactId: string) => {
    try {
      const response = await mockGetContactInteractionsAPI(contactId);

      if (response.success && response.data) {
        return response.data;
      }
      return [];
    } catch (error) {
      console.error('Get contact interactions error:', error);
      return [];
    }
  },

  updateLastInteraction: async (contactId: string) => {
    return await get().updateContact(contactId, {
      lastInteraction: new Date().toISOString(),
    });
  },

  // Statistics
  loadContactsStats: async () => {
    try {
      const response = await mockLoadContactsStatsAPI();

      if (response.success && response.data) {
        set({ stats: response.data });
        return true;
      }
      return false;
    } catch (error) {
      console.error('Load contacts stats error:', error);
      return false;
    }
  },

  getSourceBreakdown: () => {
    const { contacts } = get();
    const sources: Record<ContactSource, number> = {
      manual: 0,
      qr_scan: 0,
      import: 0,
      card_view: 0,
      referral: 0,
    };

    contacts.forEach(contact => {
      sources[contact.source] = (sources[contact.source] || 0) + 1;
    });

    return Object.entries(sources)
      .map(([source, count]) => ({ source: source as ContactSource, count }))
      .filter(item => item.count > 0)
      .sort((a, b) => b.count - a.count);
  },

  getTagsUsage: () => {
    const { contacts } = get();
    const tagCounts: Record<string, number> = {};

    contacts.forEach(contact => {
      contact.tags.forEach(tag => {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      });
    });

    return Object.entries(tagCounts)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count);
  },

  getInteractionStats: () => {
    const { contacts } = get();
    const totalContacts = contacts.length;
    const totalInteractions = contacts.reduce((sum, contact) => sum + contact.interactionCount, 0);
    const contactsWithInteractions = contacts.filter(contact => contact.interactionCount > 0).length;

    return {
      totalInteractions,
      averageInteractions: totalContacts > 0 ? totalInteractions / totalContacts : 0,
      interactionRate: totalContacts > 0 ? (contactsWithInteractions / totalContacts) * 100 : 0,
      mostActiveContact: contacts.reduce((prev, current) =>
        current.interactionCount > prev.interactionCount ? current : prev
      , contacts[0] || null),
    };
  },

  // Selection Management
  toggleSelection: (contactId: string) => {
    set(state => ({
      selectedContacts: state.selectedContacts.includes(contactId)
        ? state.selectedContacts.filter(id => id !== contactId)
        : [...state.selectedContacts, contactId],
    }));
  },

  selectAll: () => {
    const { contacts } = get();
    set({ selectedContacts: contacts.map(contact => contact.id) });
  },

  selectNone: () => {
    set({ selectedContacts: [] });
  },

  toggleSelectionMode: () => {
    set(state => ({
      isSelectionMode: !state.isSelectionMode,
      selectedContacts: !state.isSelectionMode ? [] : state.selectedContacts,
    }));
  },

  getSelectedContacts: () => {
    const { contacts, selectedContacts } = get();
    return contacts.filter(contact => selectedContacts.includes(contact.id));
  },

  // UI State Management
  setSelectedContact: (contact: Contact | null) => {
    set({ selectedContact: contact });
  },

  setSelectedGroup: (group: ContactGroup | null) => {
    set({ selectedGroup: group });
  },

  toggleContactDetails: () => {
    set(state => ({ showContactDetails: !state.showContactDetails }));
  },

  setActiveTab: (tab: 'all' | 'favorites' | 'recent' | 'groups') => {
    set({ activeTab: tab });
  },

  // Settings Management
  updateSettings: async (newSettings: Partial<ContactSettings>) => {
    try {
      const updatedSettings = { ...get().settings, ...newSettings };

      const response = await mockUpdateContactSettingsAPI(updatedSettings);

      if (response.success) {
        set({ settings: updatedSettings });
        await AsyncStorage.setItem(STORAGE_KEYS.CONTACT_SETTINGS, JSON.stringify(updatedSettings));
        return true;
      }
      return false;
    } catch (error) {
      console.error('Update settings error:', error);
      return false;
    }
  },

  resetSettings: async () => {
    return await get().updateSettings(defaultSettings);
  },

  // Storage Management
  syncContactsToStorage: async () => {
    try {
      const { contacts, groups, stats } = get();
      await AsyncStorage.multiSet([
        [STORAGE_KEYS.CONTACTS, JSON.stringify(contacts)],
        [STORAGE_KEYS.CONTACT_GROUPS, JSON.stringify(groups)],
      ]);
      return true;
    } catch (error) {
      console.error('Sync contacts to storage error:', error);
      return false;
    }
  },

  loadContactsFromStorage: async () => {
    try {
      const stored = await AsyncStorage.multiGet([
        STORAGE_KEYS.CONTACTS,
        STORAGE_KEYS.CONTACT_GROUPS,
        STORAGE_KEYS.CONTACT_SETTINGS,
      ]);

      const [
        [, contactsData],
        [, groupsData],
        [, settingsData],
      ] = stored;

      if (contactsData) {
        const contacts = JSON.parse(contactsData);
        set({ contacts });
      }

      if (groupsData) {
        const groups = JSON.parse(groupsData);
        set({ groups });
      }

      if (settingsData) {
        const settings = JSON.parse(settingsData);
        set({ settings });
      }

      return true;
    } catch (error) {
      console.error('Load contacts from storage error:', error);
      return false;
    }
  },

  // Utilities
  clearError: () => set({ error: null }),
  clearCreateError: () => set({ createError: null }),
  clearUpdateError: () => set({ updateError: null }),
  clearDeleteError: () => set({ deleteError: null }),
  clearImportError: () => set({ importError: null }),
  clearExportError: () => set({ exportError: null }),

  resetState: () => {
    set({
      contacts: [],
      selectedContacts: [],
      selectedContact: null,
      recentContacts: [],
      favoriteContacts: [],
      groups: [],
      selectedGroup: null,
      availableTags: [],
      isLoading: false,
      isCreating: false,
      isUpdating: false,
      isDeleting: false,
      isImporting: false,
      isExporting: false,
      isSyncing: false,
      isSearching: false,
      searchQuery: '',
      searchResults: [],
      filterTags: [],
      filterSource: [],
      filterGroup: null,
      showFavoritesOnly: false,
      showRecentOnly: false,
      sortBy: 'name',
      sortOrder: 'asc',
      viewMode: 'list',
      importProgress: 0,
      exportProgress: 0,
      lastImportDate: null,
      lastExportDate: null,
      duplicateContacts: [],
      stats: {
        totalContacts: 0,
        newThisMonth: 0,
        topSources: [],
        interactionRate: 0,
        favoriteCount: 0,
        groupsCount: 0,
        duplicatesCount: 0,
      },
      settings: defaultSettings,
      error: null,
      createError: null,
      updateError: null,
      deleteError: null,
      importError: null,
      exportError: null,
      currentPage: 1,
      totalPages: 1,
      hasMore: false,
      isSelectionMode: false,
      showContactDetails: false,
      activeTab: 'all',
    });
  },
});

// Utility Functions
const generateContactId = (): string => {
  return 'contact_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
};

const generateGroupId = (): string => {
  return 'group_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
};

// Mock API Functions (replace with real API calls)
const mockCreateContactAPI = async (contact: Contact): Promise<ApiResponse<Contact>> => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  return { success: true, data: contact };
};

const mockUpdateContactAPI = async (contactId: string, updates: Partial<Contact>): Promise<ApiResponse<Contact>> => {
  await new Promise(resolve => setTimeout(resolve, 800));
  return { success: true, data: updates as Contact };
};

const mockDeleteContactAPI = async (contactId: string): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 800));
  return { success: true, data: undefined };
};

const mockLoadUserContactsAPI = async (page = 1): Promise<ApiResponse<PaginatedResponse<Contact>>> => {
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Mock contacts data
  const mockContacts: Contact[] = [
    {
      id: 'contact_1',
      userId: 'user_1',
      name: 'سارة أحمد',
      email: 'sara@example.com',
      phone: '+966501234567',
      company: 'شركة التقنية المتقدمة',
      position: 'مديرة المشاريع',
      avatar: 'https://example.com/avatar1.jpg',
      notes: 'تم اللقاء في المؤتمر التقني',
      tags: ['عمل', 'تقنية', 'مشاريع'],
      source: 'qr_scan',
      lastInteraction: '2024-12-15T10:30:00Z',
      interactionCount: 5,
      isFavorite: true,
      customFields: [
        { id: 'linkedin', label: 'LinkedIn', value: 'sara-ahmed', type: 'url' },
      ],
      socialLinks: [
        { platform: 'linkedin', url: 'https://linkedin.com/in/sara-ahmed', isActive: true },
      ],
      address: {
        city: 'الرياض',
        country: 'السعودية',
      },
      createdAt: '2024-11-01T10:00:00Z',
      updatedAt: '2024-12-15T08:00:00Z',
    },
    {
      id: 'contact_2',
      userId: 'user_1',
      name: 'محمد الغامدي',
      email: 'mohammed@design.co',
      phone: '+966507654321',
      company: 'استوديو التصميم',
      position: 'مصمم UI/UX',
      avatar: null,
      notes: 'مصمم موهوب، يمكن التعاون معه',
      tags: ['تصميم', 'UI', 'UX'],
      source: 'card_view',
      lastInteraction: '2024-12-14T15:20:00Z',
      interactionCount: 3,
      isFavorite: false,
      customFields: [],
      socialLinks: [
        { platform: 'instagram', url: 'https://instagram.com/mohammed_design', isActive: true },
        { platform: 'behance', url: 'https://behance.net/mohammed', isActive: true },
      ],
      createdAt: '2024-11-15T14:30:00Z',
      updatedAt: '2024-12-14T15:20:00Z',
    },
  ];

  return {
    success: true,
    data: {
      data: mockContacts,
      total: mockContacts.length,
      page,
      limit: 20,
      totalPages: 1,
      hasMore: false,
    },
  };
};

const mockLoadContactByIdAPI = async (contactId: string): Promise<ApiResponse<Contact>> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  return { success: false, error: 'جهة الاتصال غير موجودة' };
};

const mockLoadRecentContactsAPI = async (): Promise<ApiResponse<Contact[]>> => {
  await new Promise(resolve => setTimeout(resolve, 600));
  return { success: true, data: [] };
};

const mockLoadFavoriteContactsAPI = async (): Promise<ApiResponse<Contact[]>> => {
  await new Promise(resolve => setTimeout(resolve, 600));
  return { success: true, data: [] };
};

const mockSearchContactsAPI = async (query: string): Promise<ApiResponse<Contact[]>> => {
  await new Promise(resolve => setTimeout(resolve, 800));
  return { success: true, data: [] };
};

const mockBulkDeleteContactsAPI = async (contactIds: string[]): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 1500));
  return { success: true, data: undefined };
};

const mockBulkUpdateContactsAPI = async (contactIds: string[], updates: Partial<Contact>): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 1200));
  return { success: true, data: undefined };
};

const mockBulkAddToGroupAPI = async (contactIds: string[], groupId: string): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 800));
  return { success: true, data: undefined };
};

const mockBulkRemoveFromGroupAPI = async (contactIds: string[], groupId: string): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 800));
  return { success: true, data: undefined };
};

const mockBulkAddTagsAPI = async (contactIds: string[], tags: string[]): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 600));
  return { success: true, data: undefined };
};

const mockBulkRemoveTagsAPI = async (contactIds: string[], tags: string[]): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 600));
  return { success: true, data: undefined };
};

const mockToggleFavoriteAPI = async (contactId: string, isFavorite: boolean): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 400));
  return { success: true, data: undefined };
};

const mockClearFavoritesAPI = async (): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 800));
  return { success: true, data: undefined };
};

const mockCreateGroupAPI = async (group: ContactGroup): Promise<ApiResponse<ContactGroup>> => {
  await new Promise(resolve => setTimeout(resolve, 600));
  return { success: true, data: group };
};

const mockUpdateGroupAPI = async (groupId: string, updates: Partial<ContactGroup>): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  return { success: true, data: undefined };
};

const mockDeleteGroupAPI = async (groupId: string): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 600));
  return { success: true, data: undefined };
};

const mockAddContactToGroupAPI = async (contactId: string, groupId: string): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 400));
  return { success: true, data: undefined };
};

const mockRemoveContactFromGroupAPI = async (contactId: string, groupId: string): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 400));
  return { success: true, data: undefined };
};

const mockLoadGroupsAPI = async (): Promise<ApiResponse<ContactGroup[]>> => {
  await new Promise(resolve => setTimeout(resolve, 600));

  const mockGroups: ContactGroup[] = [
    {
      id: 'group_1',
      name: 'العمل',
      color: '#006BE3',
      contactIds: ['contact_1'],
      createdAt: '2024-11-01T10:00:00Z',
      updatedAt: '2024-12-01T10:00:00Z',
    },
    {
      id: 'group_2',
      name: 'التصميم',
      color: '#7EDDB9',
      contactIds: ['contact_2'],
      createdAt: '2024-11-15T10:00:00Z',
      updatedAt: '2024-12-01T10:00:00Z',
    },
  ];

  return { success: true, data: mockGroups };
};

const mockImportContactsAPI = async (source: string, data: any): Promise<ApiResponse<{ contacts: Contact[], duplicates: Contact[] }>> => {
  await new Promise(resolve => setTimeout(resolve, 3000));

  return {
    success: true,
    data: {
      contacts: [],
      duplicates: [],
    },
  };
};

const mockExportContactsAPI = async (format: string, contactIds?: string[]): Promise<ApiResponse<{ downloadUrl: string }>> => {
  await new Promise(resolve => setTimeout(resolve, 2000));

  return {
    success: true,
    data: {
      downloadUrl: `https://api.mazyone.com/export/contacts.${format}`,
    },
  };
};

const mockDetectDuplicatesAPI = async (): Promise<ApiResponse<Contact[]>> => {
  await new Promise(resolve => setTimeout(resolve, 1500));
  return { success: true, data: [] };
};

const mockMergeDuplicatesAPI = async (primaryContactId: string, duplicateContactIds: string[]): Promise<ApiResponse<Contact>> => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  return { success: true, data: {} as Contact };
};

const mockResolveDuplicateAPI = async (contactId: string, action: string): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  return { success: true, data: undefined };
};

const mockSyncWithDeviceAPI = async (): Promise<ApiResponse<{ newContacts: Contact[] }>> => {
  await new Promise(resolve => setTimeout(resolve, 2000));
  return { success: true, data: { newContacts: [] } };
};

const mockSyncWithCloudAPI = async (provider: string): Promise<ApiResponse<{ newContacts: Contact[] }>> => {
  await new Promise(resolve => setTimeout(resolve, 2500));
  return { success: true, data: { newContacts: [] } };
};

const mockRecordInteractionAPI = async (contactId: string, type: string): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 300));
  return { success: true, data: undefined };
};

const mockGetContactInteractionsAPI = async (contactId: string): Promise<ApiResponse<any[]>> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  return { success: true, data: [] };
};

const mockLoadContactsStatsAPI = async (): Promise<ApiResponse<any>> => {
  await new Promise(resolve => setTimeout(resolve, 800));

  const mockStats = {
    totalContacts: 247,
    newThisMonth: 23,
    topSources: [
      { source: 'qr_scan', count: 98 },
      { source: 'manual', count: 87 },
      { source: 'card_view', count: 45 },
      { source: 'import', count: 17 },
    ],
    interactionRate: 68.5,
    favoriteCount: 34,
    groupsCount: 8,
    duplicatesCount: 3,
  };

  return { success: true, data: mockStats };
};

const mockUpdateContactSettingsAPI = async (settings: ContactSettings): Promise<ApiResponse<void>> => {
  await new Promise(resolve => setTimeout(resolve, 400));
  return { success: true, data: undefined };
};
