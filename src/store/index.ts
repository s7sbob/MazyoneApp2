// تصدير جميع ملفات إدارة الحالة

export { default as useStore } from './useStore';
export * from './useStore';
export * from './slices';

// Re-export specific hooks for convenience
export {
  useAuth,
  useCards,
  useContacts,
  useQR,
  useUI,
  useSync,
} from './useStore';

// Types re-exports
export type { AppStore } from './useStore';
export type {
  AuthSlice,
  CardsSlice,
  ContactsSlice,
  QRSlice,
} from './slices';
