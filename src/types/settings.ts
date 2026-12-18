export type ThemeMode = 'terang' | 'gelap';
export type DisplayScale = 'kecil' | 'normal' | 'besar';
export type AutoLogoutOption = 0 | 15 | 30 | 60;
export type ReceiptPaperSize = '58mm' | '80mm' | 'a4';

export interface StoreProfileSettings {
  storeName: string;
  storeAddress: string;
  storePhone: string;
  storeEmail: string;
  storeLogoDataUrl: string;
}

export interface ReceiptSettings {
  receiptStoreName: string;
  showAddressAndPhone: boolean;
  openingMessage: string;
  closingMessage: string;
  showDateTime: boolean;
  showInvoiceNumber: boolean;
  paperSize: ReceiptPaperSize;
}

export interface StockAlertSettings {
  minStockThreshold: number;
  alertLowStock: boolean;
  alertOutOfStock: boolean;
}

export interface DisplaySettings {
  theme: ThemeMode;
  uiScale: DisplayScale;
  language: 'id';
}

export interface NotificationSettings {
  notifyTransaction: boolean;
  notifyLowStock: boolean;
  notifyOutOfStock: boolean;
}

export interface SecuritySettings {
  keepLoggedIn: boolean;
  autoLogoutMinutes: AutoLogoutOption;
  strictStoreIsolation: boolean;
}

export interface StoreSettings {
  storeId: string;
  updatedAt: string;
  storeProfile: StoreProfileSettings;
  receipt: ReceiptSettings;
  stock: StockAlertSettings;
  display: DisplaySettings;
  notifications: NotificationSettings;
  security: SecuritySettings;
}
