import { APP_IDENTITY } from '../config/appConfig';
import {
  DEFAULT_MIN_STOCK_THRESHOLD,
  loadMinStockThreshold,
  saveMinStockThreshold,
} from './productService';
import {
  DEFAULT_STORE_ID,
  DEFAULT_STORE_NAME,
} from './userService';
import {
  DisplayScale,
  NotificationSettings,
  ReceiptPaperSize,
  ReceiptSettings,
  SecuritySettings,
  StockAlertSettings,
  StoreProfileSettings,
  StoreSettings,
  ThemeMode,
} from '../types/settings';

export const STORE_SETTINGS_STORAGE_KEY = 'kasirku_store_settings_v1';
export const SETTINGS_UPDATED_EVENT = 'kasirku:settings-updated';

function hasWindow(): boolean {
  return (
    typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
  );
}

export function buildDefaultStoreSettings(
  storeId: string = DEFAULT_STORE_ID,
  storeName: string = DEFAULT_STORE_NAME
): StoreSettings {
  const initialThreshold =
    storeId === DEFAULT_STORE_ID
      ? loadMinStockThreshold()
      : DEFAULT_MIN_STOCK_THRESHOLD;

  return {
    storeId,
    updatedAt: new Date().toISOString(),
    storeProfile: {
      storeName: storeName || DEFAULT_STORE_NAME,
      storeAddress: 'Jl. Merdeka No. 12, Jakarta',
      storePhone: '0812-3456-7890',
      storeEmail: 'toko@kasirku.id',
      storeLogoDataUrl: '',
    },
    receipt: {
      receiptStoreName: storeName || APP_IDENTITY.name,
      showAddressAndPhone: true,
      openingMessage: APP_IDENTITY.tagline,
      closingMessage: 'Terima kasih telah berbelanja di toko kami.',
      showDateTime: true,
      showInvoiceNumber: true,
      paperSize: '80mm',
    },
    stock: {
      minStockThreshold: initialThreshold,
      alertLowStock: true,
      alertOutOfStock: true,
    },
    display: {
      theme: 'terang',
      uiScale: 'normal',
      language: 'id',
    },
    notifications: {
      notifyTransaction: true,
      notifyLowStock: true,
      notifyOutOfStock: true,
    },
    security: {
      keepLoggedIn: true,
      autoLogoutMinutes: 0,
      strictStoreIsolation: true,
    },
  };
}

function normalizeStoreSettings(
  raw: Partial<StoreSettings> | null | undefined,
  storeId: string,
  fallbackStoreName?: string
): StoreSettings {
  const defaults = buildDefaultStoreSettings(storeId, fallbackStoreName);
  if (!raw || typeof raw !== 'object') return defaults;

  const threshold = Number(raw.stock?.minStockThreshold);
  const validThreshold =
    Number.isFinite(threshold) && threshold >= 1 && threshold <= 9999
      ? Math.floor(threshold)
      : defaults.stock.minStockThreshold;

  const theme: ThemeMode = raw.display?.theme === 'gelap' ? 'gelap' : 'terang';
  const uiScale: DisplayScale =
    raw.display?.uiScale === 'kecil' || raw.display?.uiScale === 'besar'
      ? raw.display.uiScale
      : 'normal';

  const autoLogout = raw.security?.autoLogoutMinutes;
  const validAutoLogout =
    autoLogout === 15 || autoLogout === 30 || autoLogout === 60
      ? autoLogout
      : 0;

  const rawPaperSize = raw.receipt?.paperSize;
  const validPaperSize: ReceiptPaperSize =
    rawPaperSize === '58mm' || rawPaperSize === '80mm' || rawPaperSize === 'a4'
      ? rawPaperSize
      : defaults.receipt.paperSize;

  return {
    storeId,
    updatedAt: raw.updatedAt ? String(raw.updatedAt) : defaults.updatedAt,
    storeProfile: {
      storeName:
        raw.storeProfile?.storeName?.trim() || defaults.storeProfile.storeName,
      storeAddress:
        raw.storeProfile?.storeAddress !== undefined
          ? String(raw.storeProfile.storeAddress)
          : defaults.storeProfile.storeAddress,
      storePhone:
        raw.storeProfile?.storePhone !== undefined
          ? String(raw.storeProfile.storePhone)
          : defaults.storeProfile.storePhone,
      storeEmail:
        raw.storeProfile?.storeEmail !== undefined
          ? String(raw.storeProfile.storeEmail)
          : defaults.storeProfile.storeEmail,
      storeLogoDataUrl:
        typeof raw.storeProfile?.storeLogoDataUrl === 'string'
          ? raw.storeProfile.storeLogoDataUrl
          : '',
    },
    receipt: {
      receiptStoreName:
        raw.receipt?.receiptStoreName?.trim() ||
        raw.storeProfile?.storeName?.trim() ||
        defaults.receipt.receiptStoreName,
      showAddressAndPhone:
        raw.receipt?.showAddressAndPhone ??
        defaults.receipt.showAddressAndPhone,
      openingMessage:
        raw.receipt?.openingMessage !== undefined
          ? String(raw.receipt.openingMessage)
          : defaults.receipt.openingMessage,
      closingMessage:
        raw.receipt?.closingMessage !== undefined
          ? String(raw.receipt.closingMessage)
          : defaults.receipt.closingMessage,
      showDateTime:
        raw.receipt?.showDateTime ?? defaults.receipt.showDateTime,
      showInvoiceNumber:
        raw.receipt?.showInvoiceNumber ?? defaults.receipt.showInvoiceNumber,
      paperSize: validPaperSize,
    },
    stock: {
      minStockThreshold: validThreshold,
      alertLowStock:
        raw.stock?.alertLowStock ?? defaults.stock.alertLowStock,
      alertOutOfStock:
        raw.stock?.alertOutOfStock ?? defaults.stock.alertOutOfStock,
    },
    display: {
      theme,
      uiScale,
      language: 'id',
    },
    notifications: {
      notifyTransaction:
        raw.notifications?.notifyTransaction ??
        defaults.notifications.notifyTransaction,
      notifyLowStock:
        raw.notifications?.notifyLowStock ??
        defaults.notifications.notifyLowStock,
      notifyOutOfStock:
        raw.notifications?.notifyOutOfStock ??
        defaults.notifications.notifyOutOfStock,
    },
    security: {
      keepLoggedIn:
        raw.security?.keepLoggedIn ?? defaults.security.keepLoggedIn,
      autoLogoutMinutes: validAutoLogout,
      strictStoreIsolation: true,
    },
  };
}

function loadAllStoreSettingsMap(): Record<string, StoreSettings> {
  if (!hasWindow()) return {};
  try {
    const raw = window.localStorage.getItem(STORE_SETTINGS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed as Record<string, StoreSettings>;
  } catch {
    return {};
  }
}

export function loadStoreSettings(
  storeId: string = DEFAULT_STORE_ID,
  fallbackStoreName?: string
): StoreSettings {
  const safeStoreId = storeId || DEFAULT_STORE_ID;
  const map = loadAllStoreSettingsMap();
  const existing = map[safeStoreId];
  const normalized = normalizeStoreSettings(
    existing,
    safeStoreId,
    fallbackStoreName
  );

  // Sinkronkan batas stok minimum apabila berubah dari halaman Stok Barang
  if (safeStoreId === DEFAULT_STORE_ID && hasWindow()) {
    const latestStockThreshold = loadMinStockThreshold();
    if (
      latestStockThreshold !== normalized.stock.minStockThreshold &&
      existing
    ) {
      normalized.stock.minStockThreshold = latestStockThreshold;
    }
  }

  return normalized;
}

export function saveStoreSettings(settings: StoreSettings): StoreSettings {
  const safeStoreId = settings.storeId || DEFAULT_STORE_ID;
  const normalized = normalizeStoreSettings(
    {
      ...settings,
      updatedAt: new Date().toISOString(),
    },
    safeStoreId
  );

  if (hasWindow()) {
    try {
      const map = loadAllStoreSettingsMap();
      map[safeStoreId] = normalized;
      window.localStorage.setItem(
        STORE_SETTINGS_STORAGE_KEY,
        JSON.stringify(map)
      );

      // Sinkronkan batas stok minimum ke productService agar Dashboard, Kasir, dan Stok Barang langsung mengikuti
      saveMinStockThreshold(normalized.stock.minStockThreshold);
      window.dispatchEvent(
        new CustomEvent(SETTINGS_UPDATED_EVENT, {
          detail: { storeId: safeStoreId },
        })
      );
    } catch {
      // Abaikan jika penyimpanan lokal penuh atau dibatasi
    }
  }

  return normalized;
}

export function updateStoreProfileSettings(
  storeId: string,
  profile: StoreProfileSettings
): { ok: boolean; error?: string; settings?: StoreSettings } {
  const storeName = profile.storeName.trim();
  if (storeName.length < 2) {
    return { ok: false, error: 'Nama toko wajib diisi minimal 2 karakter.' };
  }

  if (profile.storeEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.storeEmail.trim())) {
    return { ok: false, error: 'Format email toko tidak valid.' };
  }

  const current = loadStoreSettings(storeId, storeName);
  const next = saveStoreSettings({
    ...current,
    storeProfile: {
      storeName,
      storeAddress: profile.storeAddress.trim(),
      storePhone: profile.storePhone.trim(),
      storeEmail: profile.storeEmail.trim(),
      storeLogoDataUrl: profile.storeLogoDataUrl,
    },
    receipt: {
      ...current.receipt,
      receiptStoreName:
        current.receipt.receiptStoreName === current.storeProfile.storeName
          ? storeName
          : current.receipt.receiptStoreName,
    },
  });

  return { ok: true, settings: next };
}

export function updateReceiptSettings(
  storeId: string,
  receipt: ReceiptSettings
): { ok: boolean; error?: string; settings?: StoreSettings } {
  if (!receipt.receiptStoreName.trim()) {
    return { ok: false, error: 'Nama toko pada struk wajib diisi.' };
  }

  const validPaperSize: ReceiptPaperSize =
    receipt.paperSize === '58mm' ||
    receipt.paperSize === '80mm' ||
    receipt.paperSize === 'a4'
      ? receipt.paperSize
      : '80mm';

  const current = loadStoreSettings(storeId);
  const next = saveStoreSettings({
    ...current,
    receipt: {
      ...receipt,
      receiptStoreName: receipt.receiptStoreName.trim(),
      openingMessage: receipt.openingMessage.trim(),
      closingMessage: receipt.closingMessage.trim(),
      paperSize: validPaperSize,
    },
  });

  return { ok: true, settings: next };
}

export function updateStockAlertSettings(
  storeId: string,
  stock: StockAlertSettings
): { ok: boolean; error?: string; settings?: StoreSettings } {
  const threshold = Number(stock.minStockThreshold);
  if (!Number.isFinite(threshold) || threshold < 1 || threshold > 9999) {
    return {
      ok: false,
      error: 'Batas minimum stok harus berupa angka bulat antara 1 hingga 9.999.',
    };
  }

  const current = loadStoreSettings(storeId);
  const next = saveStoreSettings({
    ...current,
    stock: {
      minStockThreshold: Math.floor(threshold),
      alertLowStock: Boolean(stock.alertLowStock),
      alertOutOfStock: Boolean(stock.alertOutOfStock),
    },
  });

  return { ok: true, settings: next };
}

export function updateDisplaySettings(
  storeId: string,
  display: { theme: ThemeMode; uiScale: DisplayScale }
): { ok: boolean; settings: StoreSettings } {
  const current = loadStoreSettings(storeId);
  const next = saveStoreSettings({
    ...current,
    display: {
      theme: display.theme,
      uiScale: display.uiScale,
      language: 'id',
    },
  });
  applyDisplayPreferencesToDocument(next.display);
  return { ok: true, settings: next };
}

export function updateNotificationSettings(
  storeId: string,
  notifications: NotificationSettings
): { ok: boolean; settings: StoreSettings } {
  const current = loadStoreSettings(storeId);
  const next = saveStoreSettings({
    ...current,
    notifications,
  });
  return { ok: true, settings: next };
}

export function updateSecuritySettings(
  storeId: string,
  security: SecuritySettings
): { ok: boolean; settings: StoreSettings } {
  const current = loadStoreSettings(storeId);
  const next = saveStoreSettings({
    ...current,
    security: {
      ...security,
      strictStoreIsolation: true,
    },
  });
  return { ok: true, settings: next };
}

export function applyDisplayPreferencesToDocument(display: {
  theme: ThemeMode;
  uiScale: DisplayScale;
}): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-theme', display.theme);
  root.setAttribute('data-ui-scale', display.uiScale);
}

export async function compressImageFileToDataUrl(
  file: File,
  maxSizePx: number = 220
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Pilih berkas gambar berformat PNG, JPG, atau WebP.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid.'));
      img.onload = () => {
        const scale = Math.min(1, maxSizePx / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser tidak mendukung pemrosesan gambar.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/webp', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
