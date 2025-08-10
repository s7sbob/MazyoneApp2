import AsyncStorage from '@react-native-async-storage/async-storage';

// Mock contacts data
const MOCK_CONTACTS = [
  {
    id: 'contact_1',
    userId: '1',
    name: 'سارة أحمد',
    title: 'مصممة UI/UX',
    company: 'شركة الإبداع الرقمي',
    email: 'sara@example.com',
    phone: '+201987654321',
    avatar: 'https://via.placeholder.com/150x150/f59e0b/ffffff?text=SA',
    cardId: null,
    tags: ['تصميم', 'واجهات', 'تعاون'],
    notes: 'مصممة ممتازة، نعمل معاً في عدة مشاريع',
    addedFrom: 'qr_scan',
    socialLinks: {
      linkedin: 'https://linkedin.com/in/sara-ahmed',
      behance: 'https://behance.net/sara_ahmed',
      instagram: '@sara.designs',
    },
    location: 'الإسكندرية، مصر',
    isFavorite: true,
    isBlocked: false,
    lastContactedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    addedAt: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'contact_2',
    userId: '1',
    name: 'محمد علي',
    title: 'مطور Backend',
    company: 'تك سوليوشنز',
    email: 'mohamed@techsolutions.com',
    phone: '+201555666777',
    avatar: 'https://via.placeholder.com/150x150/10b981/ffffff?text=MA',
    cardId: 'shared_card_1',
    tags: ['برمجة', 'Node.js', 'قواعد البيانات'],
    notes: 'خبير في تطوير APIs، يمكن الاعتماد عليه',
    addedFrom: 'manual',
    socialLinks: {
      linkedin: 'https://linkedin.com/in/mohamed-ali-dev',
      github: 'https://github.com/mohamed-ali',
      twitter: '@mohamed_backend',
    },
    location: 'القاهرة، مصر',
    isFavorite: false,
    isBlocked: false,
    lastContactedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    addedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'contact_3',
    userId: '1',
    name: 'فاطمة حسن',
    title: 'مديرة تسويق',
    company: 'وكالة النجاح الرقمي',
    email: 'fatima@digitalsuccessagency.com',
    phone: '+201444555666',
    avatar: 'https://via.placeholder.com/150x150/8b5cf6/ffffff?text=FH',
    cardId: 'shared_card_2',
    tags: ['تسويق', 'وسائل التواصل', 'استراتيجية'],
    notes: 'خبيرة في التسويق الرقمي والحملات الإعلانية',
    addedFrom: 'card_share',
    socialLinks: {
      linkedin: 'https://linkedin.com/in/fatima-hassan',
      facebook: 'https://facebook.com/fatima.marketing',
      instagram: '@fatima_marketing',
    },
    location: 'دبي، الإمارات',
    isFavorite: true,
    isBlocked: false,
    lastContactedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    addedAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'contact_4',
    userId: '1',
    name: 'عبدالله محمود',
    title: 'رائد أعمال',
    company: 'ستارت أب انوفيشن',
    email: 'abdullah@startupinnovation.com',
    phone: '+966501234567',
    avatar: 'https://via.placeholder.com/150x150/ef4444/ffffff?text=AM',
    cardId: null,
    tags: ['ريادة أعمال', 'استثمار', 'تقنية'],
    notes: 'يبحث عن شراكات تقنية لشركته الناشئة',
    addedFrom: 'qr_scan',
    socialLinks: {
      linkedin: 'https://linkedin.com/in/abdullah-entrepreneur',
      twitter: '@abdullah_startup',
    },
    location: 'الرياض، السعودية',
    isFavorite: false,
    isBlocked: false,
    lastContactedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    addedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

export interface Contact {
  id: string;
  userId: string;
  name: string;
  title?: string;
  company?: string;
  email?: string;
  phone?: string;
  avatar?: string;
  cardId?: string;
  tags: string[];
  notes?: string;
  addedFrom: 'manual' | 'qr_scan' | 'card_share' | 'import';
  socialLinks: {
    linkedin?: string;
    twitter?: string;
    instagram?: string;
    facebook?: string;
    github?: string;
    behance?: string;
    youtube?: string;
    website?: string;
  };
  location?: string;
  isFavorite: boolean;
  isBlocked: boolean;
  lastContactedAt?: string;
  addedAt: string;
  updatedAt: string;
}

export interface ContactGroup {
  id: string;
  userId: string;
  name: string;
  description?: string;
  color: string;
  contactIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateContactData {
  name: string;
  title?: string;
  company?: string;
  email?: string;
  phone?: string;
  avatar?: string;
  tags?: string[];
  notes?: string;
  socialLinks?: Partial<Contact['socialLinks']>;
  location?: string;
}

export interface ContactsResponse {
  success: boolean;
  data?: {
    contacts?: Contact[];
    contact?: Contact;
    groups?: ContactGroup[];
    group?: ContactGroup;
    stats?: any;
  };
  message?: string;
  errors?: string[];
}

// Simulate network delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export class ContactsService {
  private static readonly CONTACTS_KEY = 'user_contacts';
  private static readonly GROUPS_KEY = 'contact_groups';

  // Get user contacts
  static async getUserContacts(userId: string): Promise<ContactsResponse> {
    await delay(800);

    try {
      const storedContacts = await AsyncStorage.getItem(this.CONTACTS_KEY);
      let contacts = storedContacts ? JSON.parse(storedContacts) : MOCK_CONTACTS;

      // Filter contacts by user ID
      contacts = contacts.filter((contact: Contact) => contact.userId === userId);

      return {
        success: true,
        data: { contacts },
      };
    } catch (error) {
      return {
        success: false,
        message: 'حدث خطأ في جلب جهات الاتصال',
        errors: ['fetch_error'],
      };
    }
  }

  // Get contact by ID
  static async getContact(contactId: string): Promise<ContactsResponse> {
    await delay(300);

    try {
      const storedContacts = await AsyncStorage.getItem(this.CONTACTS_KEY);
      const contacts = storedContacts ? JSON.parse(storedContacts) : MOCK_CONTACTS;

      const contact = contacts.find((c: Contact) => c.id === contactId);
      if (!contact) {
        return {
          success: false,
          message: 'جهة الاتصال غير موجودة',
          errors: ['contact_not_found'],
        };
      }

      return {
        success: true,
        data: { contact },
      };
    } catch (error) {
      return {
        success: false,
        message: 'حدث خطأ في جلب جهة الاتصال',
        errors: ['fetch_error'],
      };
    }
  }

  // Add new contact
  static async addContact(userId: string, contactData: CreateContactData): Promise<ContactsResponse> {
    await delay(1000);

    try {
      const storedContacts = await AsyncStorage.getItem(this.CONTACTS_KEY);
      const contacts = storedContacts ? JSON.parse(storedContacts) : [...MOCK_CONTACTS];

      // Check if contact already exists
      const existingContact = contacts.find(
        (c: Contact) => c.userId === userId && 
        (c.email === contactData.email || c.phone === contactData.phone)
      );

      if (existingContact) {
        return {
          success: false,
          message: 'جهة الاتصال موجودة بالفعل',
          errors: ['contact_exists'],
        };
      }

      // Create new contact
      const newContact: Contact = {
        id: `contact_${Date.now()}`,
        userId,
        name: contactData.name,
        title: contactData.title,
        company: contactData.company,
        email: contactData.email,
        phone: contactData.phone,
        avatar: contactData.avatar,
        cardId: null,
        tags: contactData.tags || [],
        notes: contactData.notes,
        addedFrom: 'manual',
        socialLinks: contactData.socialLinks || {},
        location: contactData.location,
        isFavorite: false,
        isBlocked: false,
        addedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      contacts.push(newContact);
      await AsyncStorage.setItem(this.CONTACTS_KEY, JSON.stringify(contacts));

      return {
        success: true,
        data: { contact: newContact },
        message: 'تم إضافة جهة الاتصال بنجاح',
      };
    } catch (error) {
      return {
        success: false,
        message: 'حدث خطأ في إضافة جهة الاتصال',
        errors: ['create_error'],
      };
    }
  }

  // Update contact
  static async updateContact(contactId: string, updateData: Partial<Contact>): Promise<ContactsResponse> {
    await delay(800);

    try {
      const storedContacts = await AsyncStorage.getItem(this.CONTACTS_KEY);
      const contacts = storedContacts ? JSON.parse(storedContacts) : MOCK_CONTACTS;

      const contactIndex = contacts.findIndex((c: Contact) => c.id === contactId);
      if (contactIndex === -1) {
        return {
          success: false,
          message: 'جهة الاتصال غير موجودة',
          errors: ['contact_not_found'],
        };
      }

      // Update contact
      contacts[contactIndex] = {
        ...contacts[contactIndex],
        ...updateData,
        updatedAt: new Date().toISOString(),
      };

      await AsyncStorage.setItem(this.CONTACTS_KEY, JSON.stringify(contacts));

      return {
        success: true,
        data: { contact: contacts[contactIndex] },
        message: 'تم تحديث جهة الاتصال بنجاح',
      };
    } catch (error) {
      return {
        success: false,
        message: 'حدث خطأ في تحديث جهة الاتصال',
        errors: ['update_error'],
      };
    }
  }

  // Delete contact
  static async deleteContact(contactId: string): Promise<ContactsResponse> {
    await delay(500);

    try {
      const storedContacts = await AsyncStorage.getItem(this.CONTACTS_KEY);
      const contacts = storedContacts ? JSON.parse(storedContacts) : MOCK_CONTACTS;

      const contactIndex = contacts.findIndex((c: Contact) => c.id === contactId);
      if (contactIndex === -1) {
        return {
          success: false,
          message: 'جهة الاتصال غير موجودة',
          errors: ['contact_not_found'],
        };
      }

      // Remove contact
      contacts.splice(contactIndex, 1);
      await AsyncStorage.setItem(this.CONTACTS_KEY, JSON.stringify(contacts));

      return {
        success: true,
        message: 'تم حذف جهة الاتصال بنجاح',
      };
    } catch (error) {
      return {
        success: false,
        message: 'حدث خطأ في حذف جهة الاتصال',
        errors: ['delete_error'],
      };
    }
  }

  // Toggle favorite status
  static async toggleFavorite(contactId: string): Promise<ContactsResponse> {
    await delay(300);

    try {
      const storedContacts = await AsyncStorage.getItem(this.CONTACTS_KEY);
      const contacts = storedContacts ? JSON.parse(storedContacts) : MOCK_CONTACTS;

      const contactIndex = contacts.findIndex((c: Contact) => c.id === contactId);
      if (contactIndex === -1) {
        return {
          success: false,
          message: 'جهة الاتصال غير موجودة',
          errors: ['contact_not_found'],
        };
      }

      // Toggle favorite
      contacts[contactIndex].isFavorite = !contacts[contactIndex].isFavorite;
      contacts[contactIndex].updatedAt = new Date().toISOString();

      await AsyncStorage.setItem(this.CONTACTS_KEY, JSON.stringify(contacts));

      return {
        success: true,
        data: { contact: contacts[contactIndex] },
        message: `تم ${contacts[contactIndex].isFavorite ? 'إضافة إلى' : 'إزالة من'} المفضلة`,
      };
    } catch (error) {
      return {
        success: false,
        message: 'حدث خطأ في تحديث المفضلة',
        errors: ['update_error'],
      };
    }
  }

  // Block/unblock contact
  static async toggleBlock(contactId: string): Promise<ContactsResponse> {
    await delay(400);

    try {
      const storedContacts = await AsyncStorage.getItem(this.CONTACTS_KEY);
      const contacts = storedContacts ? JSON.parse(storedContacts) : MOCK_CONTACTS;

      const contactIndex = contacts.findIndex((c: Contact) => c.id === contactId);
      if (contactIndex === -1) {
        return {
          success: false,
          message: 'جهة الاتصال غير موجودة',
          errors: ['contact_not_found'],
        };
      }

      // Toggle block status
      contacts[contactIndex].isBlocked = !contacts[contactIndex].isBlocked;
      contacts[contactIndex].updatedAt = new Date().toISOString();

      await AsyncStorage.setItem(this.CONTACTS_KEY, JSON.stringify(contacts));

      return {
        success: true,
        data: { contact: contacts[contactIndex] },
        message: `تم ${contacts[contactIndex].isBlocked ? 'حظر' : 'إلغاء حظر'} جهة الاتصال`,
      };
    } catch (error) {
      return {
        success: false,
        message: 'حدث خطأ في تحديث حالة الحظر',
        errors: ['update_error'],
      };
    }
  }

  // Search contacts
  static async searchContacts(userId: string, query: string): Promise<ContactsResponse> {
    await delay(400);

    try {
      const storedContacts = await AsyncStorage.getItem(this.CONTACTS_KEY);
      const allContacts = storedContacts ? JSON.parse(storedContacts) : MOCK_CONTACTS;

      // Filter and search
      const contacts = allContacts
        .filter((contact: Contact) => contact.userId === userId)
        .filter((contact: Contact) => {
          const searchText = query.toLowerCase();
          return (
            contact.name.toLowerCase().includes(searchText) ||
            contact.title?.toLowerCase().includes(searchText) ||
            contact.company?.toLowerCase().includes(searchText) ||
            contact.email?.toLowerCase().includes(searchText) ||
            contact.tags.some(tag => tag.toLowerCase().includes(searchText))
          );
        });

      return {
        success: true,
        data: { contacts },
      };
    } catch (error) {
      return {
        success: false,
        message: 'حدث خطأ في البحث',
        errors: ['search_error'],
      };
    }
  }

  // Get contacts by tag
  static async getContactsByTag(userId: string, tag: string): Promise<ContactsResponse> {
    await delay(400);

    try {
      const storedContacts = await AsyncStorage.getItem(this.CONTACTS_KEY);
      const allContacts = storedContacts ? JSON.parse(storedContacts) : MOCK_CONTACTS;

      const contacts = allContacts
        .filter((contact: Contact) => contact.userId === userId)
        .filter((contact: Contact) => contact.tags.includes(tag));

      return {
        success: true,
        data: { contacts },
      };
    } catch (error) {
      return {
        success: false,
        message: 'حدث خطأ في جلب جهات الاتصال',
        errors: ['fetch_error'],
      };
    }
  }

  // Get favorite contacts
  static async getFavoriteContacts(userId: string): Promise<ContactsResponse> {
    await delay(300);

    try {
      const storedContacts = await AsyncStorage.getItem(this.CONTACTS_KEY);
      const allContacts = storedContacts ? JSON.parse(storedContacts) : MOCK_CONTACTS;

      const contacts = allContacts
        .filter((contact: Contact) => contact.userId === userId && contact.isFavorite);

      return {
        success: true,
        data: { contacts },
      };
    } catch (error) {
      return {
        success: false,
        message: 'حدث خطأ في جلب المفضلة',
        errors: ['fetch_error'],
      };
    }
  }

  // Get contact statistics
  static async getContactStats(userId: string): Promise<ContactsResponse> {
    await delay(500);

    try {
      const storedContacts = await AsyncStorage.getItem(this.CONTACTS_KEY);
      const allContacts = storedContacts ? JSON.parse(storedContacts) : MOCK_CONTACTS;

      const userContacts = allContacts.filter((contact: Contact) => contact.userId === userId);

      const stats = {
        totalContacts: userContacts.length,
        favoriteContacts: userContacts.filter(c => c.isFavorite).length,
        blockedContacts: userContacts.filter(c => c.isBlocked).length,
        recentlyAdded: userContacts.filter(c => 
          new Date(c.addedAt).getTime() > Date.now() - 7 * 24 * 60 * 60 * 1000
        ).length,
        byAddedFrom: {
          manual: userContacts.filter(c => c.addedFrom === 'manual').length,
          qr_scan: userContacts.filter(c => c.addedFrom === 'qr_scan').length,
          card_share: userContacts.filter(c => c.addedFrom === 'card_share').length,
          import: userContacts.filter(c => c.addedFrom === 'import').length,
        },
        topTags: this.getTopTags(userContacts),
        growthData: this.getGrowthData(userContacts),
      };

      return {
        success: true,
        data: { stats },
      };
    } catch (error) {
      return {
        success: false,
        message: 'حدث خطأ في جلب الإحصائيات',
        errors: ['fetch_error'],
      };
    }
  }

  // Add contact from card
  static async addContactFromCard(userId: string, cardData: any): Promise<ContactsResponse> {
    await delay(800);

    try {
      const contactData: CreateContactData = {
        name: cardData.personal?.name || '',
        title: cardData.personal?.title,
        company: cardData.personal?.company,
        email: cardData.contact?.email,
        phone: cardData.contact?.phone,
        avatar: cardData.personal?.avatar,
        socialLinks: cardData.social || {},
        location: cardData.contact?.address,
        tags: cardData.business?.services || [],
        notes: `تم الإضافة من البطاقة الإلكترونية - ${cardData.business?.description || ''}`,
      };

      const result = await this.addContact(userId, contactData);
      
      if (result.success && result.data?.contact) {
        // Update the contact to indicate it was added from a card
        result.data.contact.addedFrom = 'card_share';
        result.data.contact.cardId = cardData.cardId;
      }

      return result;
    } catch (error) {
      return {
        success: false,
        message: 'حدث خطأ في إضافة جهة الاتصال من البطاقة',
        errors: ['create_error'],
      };
    }
  }

  // Update last contacted timestamp
  static async updateLastContacted(contactId: string): Promise<ContactsResponse> {
    await delay(200);

    try {
      const storedContacts = await AsyncStorage.getItem(this.CONTACTS_KEY);
      const contacts = storedContacts ? JSON.parse(storedContacts) : MOCK_CONTACTS;

      const contactIndex = contacts.findIndex((c: Contact) => c.id === contactId);
      if (contactIndex === -1) {
        return {
          success: false,
          message: 'جهة الاتصال غير موجودة',
          errors: ['contact_not_found'],
        };
      }

      // Update last contacted
      contacts[contactIndex].lastContactedAt = new Date().toISOString();
      contacts[contactIndex].updatedAt = new Date().toISOString();

      await AsyncStorage.setItem(this.CONTACTS_KEY, JSON.stringify(contacts));

      return {
        success: true,
        data: { contact: contacts[contactIndex] },
      };
    } catch (error) {
      return {
        success: false,
        message: 'حدث خطأ في التحديث',
        errors: ['update_error'],
      };
    }
  }

  // Helper methods
  private static getTopTags(contacts: Contact[]): Array<{tag: string, count: number}> {
    const tagCounts: Record<string, number> = {};
    
    contacts.forEach(contact => {
      contact.tags.forEach(tag => {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      });
    });

    return Object.entries(tagCounts)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }

  private static getGrowthData(contacts: Contact[]): Array<{date: string, count: number}> {
    const last30Days = Array.from({ length: 30 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (29 - i));
      return date.toISOString().split('T')[0];
    });

    return last30Days.map(date => ({
      date,
      count: contacts.filter(contact => 
        contact.addedAt.startsWith(date)
      ).length,
    }));
  }
}