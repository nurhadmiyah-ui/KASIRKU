import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  Info,
  Lock,
  LogOut,
  Monitor,
  Package,
  Palette,
  Printer,
  Receipt,
  Save,
  ShieldCheck,
  Store,
  Sun,
  Moon,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import { APP_IDENTITY, formatRupiah } from '../config/appConfig';
import { useAuth } from '../contexts/AuthContext';
import { loadProducts, summarizeProducts } from '../services/productService';
import {
  getReceiptPaperMeta,
  RECEIPT_PAPER_OPTIONS,
} from '../services/receiptExportService';
import {
  compressImageFileToDataUrl,
  loadStoreSettings,
  updateDisplaySettings,
  updateNotificationSettings,
  updateReceiptSettings,
  updateSecuritySettings,
  updateStockAlertSettings,
  updateStoreProfileSettings,
} from '../services/settingsService';
import {
  changeOwnPassword,
  syncStoreNameAcrossStoreUsers,
  toAuthUser,
  updateOwnProfile,
} from '../services/userService';
import { AuthUser } from '../types/auth';
import {
  AutoLogoutOption,
  DisplayScale,
  ReceiptPaperSize,
  StoreSettings,
  ThemeMode,
} from '../types/settings';
import { SaleTransaction } from '../types/transaction';
import { HelpCenterPage } from './HelpCenterPage';
import { ReceiptModal } from './ReceiptModal';

interface SettingsPageProps {
  user: AuthUser;
}

type SettingsTabId =
  | 'toko'
  | 'akun'
  | 'struk'
  | 'stok'
  | 'tampilan'
  | 'notifikasi'
  | 'keamanan'
  | 'bantuan'
  | 'tentang';

interface SettingsNavOption {
  id: SettingsTabId;
  label: string;
  shortDesc: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SETTINGS_NAV_OPTIONS: SettingsNavOption[] = [
  {
    id: 'toko',
    label: 'Pengaturan Toko',
    shortDesc: 'Identitas, kontak, logo',
    icon: Store,
  },
  {
    id: 'akun',
    label: 'Pengaturan Akun',
    shortDesc: 'Profil, foto, sandi',
    icon: User,
  },
  {
    id: 'struk',
    label: 'Pengaturan Struk',
    shortDesc: 'Header, pesan, format',
    icon: Receipt,
  },
  {
    id: 'stok',
    label: 'Pengaturan Stok',
    shortDesc: 'Batas minimum & info',
    icon: Package,
  },
  {
    id: 'tampilan',
    label: 'Pengaturan Tampilan',
    shortDesc: 'Tema, ukuran, bahasa',
    icon: Palette,
  },
  {
    id: 'notifikasi',
    label: 'Pengaturan Notifikasi',
    shortDesc: 'Transaksi & stok',
    icon: Bell,
  },
  {
    id: 'keamanan',
    label: 'Pengaturan Keamanan',
    shortDesc: 'Sesi login & isolasi',
    icon: ShieldCheck,
  },
  {
    id: 'bantuan',
    label: 'Pusat Bantuan',
    shortDesc: 'Panduan, solusi, laporan',
    icon: HelpCircle,
  },
  {
    id: 'tentang',
    label: 'Informasi Aplikasi',
    shortDesc: 'Versi & deskripsi',
    icon: Info,
  },
];

export function SettingsPage({ user }: SettingsPageProps) {
  const { refreshSessionUser, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<SettingsTabId>('toko');
  const [settings, setSettings] = useState<StoreSettings>(() =>
    loadStoreSettings(user.storeId, user.storeName)
  );

  // State 1: Pengaturan Toko
  const [storeName, setStoreName] = useState(settings.storeProfile.storeName);
  const [storeAddress, setStoreAddress] = useState(
    settings.storeProfile.storeAddress
  );
  const [storePhone, setStorePhone] = useState(settings.storeProfile.storePhone);
  const [storeEmail, setStoreEmail] = useState(settings.storeProfile.storeEmail);
  const [storeLogoDataUrl, setStoreLogoDataUrl] = useState(
    settings.storeProfile.storeLogoDataUrl
  );
  const storeLogoInputRef = useRef<HTMLInputElement | null>(null);

  // State 2: Pengaturan Akun
  const [profileName, setProfileName] = useState(user.displayName);
  const [profilePhone, setProfilePhone] = useState(
    user.phone && user.phone !== '-' ? user.phone : ''
  );
  const [avatarDataUrl, setAvatarDataUrl] = useState(user.avatarDataUrl || '');
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);

  // State 3: Pengaturan Struk
  const [receiptStoreName, setReceiptStoreName] = useState(
    settings.receipt.receiptStoreName
  );
  const [showAddressAndPhone, setShowAddressAndPhone] = useState(
    settings.receipt.showAddressAndPhone
  );
  const [openingMessage, setOpeningMessage] = useState(
    settings.receipt.openingMessage
  );
  const [closingMessage, setClosingMessage] = useState(
    settings.receipt.closingMessage
  );
  const [showDateTime, setShowDateTime] = useState(
    settings.receipt.showDateTime
  );
  const [showInvoiceNumber, setShowInvoiceNumber] = useState(
    settings.receipt.showInvoiceNumber
  );
  const [paperSize, setPaperSize] = useState<ReceiptPaperSize>(
    settings.receipt.paperSize
  );
  const [previewSampleOpen, setPreviewSampleOpen] = useState(false);
  const receiptLogoInputRef = useRef<HTMLInputElement | null>(null);

  // State 4: Pengaturan Stok
  const [minThresholdText, setMinThresholdText] = useState(
    String(settings.stock.minStockThreshold)
  );
  const [alertLowStock, setAlertLowStock] = useState(
    settings.stock.alertLowStock
  );
  const [alertOutOfStock, setAlertOutOfStock] = useState(
    settings.stock.alertOutOfStock
  );

  // State 5: Pengaturan Tampilan
  const [themeMode, setThemeMode] = useState<ThemeMode>(settings.display.theme);
  const [uiScale, setUiScale] = useState<DisplayScale>(settings.display.uiScale);

  // State 6: Pengaturan Notifikasi
  const [notifyTransaction, setNotifyTransaction] = useState(
    settings.notifications.notifyTransaction
  );
  const [notifyLowStock, setNotifyLowStock] = useState(
    settings.notifications.notifyLowStock
  );
  const [notifyOutOfStock, setNotifyOutOfStock] = useState(
    settings.notifications.notifyOutOfStock
  );

  // State 7: Pengaturan Keamanan
  const [keepLoggedIn, setKeepLoggedIn] = useState(
    settings.security.keepLoggedIn
  );
  const [autoLogoutMinutes, setAutoLogoutMinutes] = useState<AutoLogoutOption>(
    settings.security.autoLogoutMinutes
  );

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const canManageStoreSettings =
    user.role === 'Pemilik Toko' || user.role === 'Admin';

  useEffect(() => {
    const fresh = loadStoreSettings(user.storeId, user.storeName);
    setSettings(fresh);
    setStoreName(fresh.storeProfile.storeName);
    setStoreAddress(fresh.storeProfile.storeAddress);
    setStorePhone(fresh.storeProfile.storePhone);
    setStoreEmail(fresh.storeProfile.storeEmail);
    setStoreLogoDataUrl(fresh.storeProfile.storeLogoDataUrl);

    setReceiptStoreName(fresh.receipt.receiptStoreName);
    setShowAddressAndPhone(fresh.receipt.showAddressAndPhone);
    setOpeningMessage(fresh.receipt.openingMessage);
    setClosingMessage(fresh.receipt.closingMessage);
    setShowDateTime(fresh.receipt.showDateTime);
    setShowInvoiceNumber(fresh.receipt.showInvoiceNumber);
    setPaperSize(fresh.receipt.paperSize);

    setMinThresholdText(String(fresh.stock.minStockThreshold));
    setAlertLowStock(fresh.stock.alertLowStock);
    setAlertOutOfStock(fresh.stock.alertOutOfStock);

    setThemeMode(fresh.display.theme);
    setUiScale(fresh.display.uiScale);

    setNotifyTransaction(fresh.notifications.notifyTransaction);
    setNotifyLowStock(fresh.notifications.notifyLowStock);
    setNotifyOutOfStock(fresh.notifications.notifyOutOfStock);

    setKeepLoggedIn(fresh.security.keepLoggedIn);
    setAutoLogoutMinutes(fresh.security.autoLogoutMinutes);
  }, [user.storeId, user.storeName]);

  useEffect(() => {
    setProfileName(user.displayName);
    setProfilePhone(user.phone && user.phone !== '-' ? user.phone : '');
    setAvatarDataUrl(user.avatarDataUrl || '');
  }, [user.displayName, user.phone, user.avatarDataUrl]);

  const parsedThresholdPreview = Math.max(
    1,
    Math.floor(Number(minThresholdText) || settings.stock.minStockThreshold)
  );
  const stockSummaryPreview = useMemo(() => {
    const products = loadProducts();
    return summarizeProducts(products, parsedThresholdPreview);
  }, [parsedThresholdPreview]);

  const showToast = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
  };

  // Handler Upload Logo Toko
  const handleStoreLogoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 220);
      setStoreLogoDataUrl(dataUrl);
      showToast(
        'success',
        'Logo siap digunakan. Tekan Simpan Informasi Toko untuk menyimpannya.'
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal memuat berkas logo.'
      );
    } finally {
      e.target.value = '';
    }
  };

  // Handler Upload Foto Profil
  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 200);
      setAvatarDataUrl(dataUrl);
      showToast(
        'success',
        'Foto profil siap digunakan. Tekan Simpan Profil Akun untuk menyimpannya.'
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal memuat foto profil.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveStoreProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageStoreSettings) {
      showToast(
        'error',
        'Hanya Pemilik Toko atau Admin yang dapat mengubah identitas toko.'
      );
      return;
    }

    const res = updateStoreProfileSettings(user.storeId, {
      storeName,
      storeAddress,
      storePhone,
      storeEmail,
      storeLogoDataUrl,
    });

    if (!res.ok || !res.settings) {
      showToast('error', res.error ?? 'Gagal menyimpan informasi toko.');
      return;
    }

    setSettings(res.settings);
    setReceiptStoreName(res.settings.receipt.receiptStoreName);
    syncStoreNameAcrossStoreUsers(
      user.storeId,
      res.settings.storeProfile.storeName
    );
    refreshSessionUser({
      ...user,
      storeName: res.settings.storeProfile.storeName,
    });
    showToast('success', 'Informasi toko berhasil disimpan.');
  };

  const handleSaveAccountProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateOwnProfile(user, {
      fullName: profileName,
      phone: profilePhone,
      avatarDataUrl,
    });

    if (!res.ok || !res.affectedUser) {
      showToast('error', res.error ?? 'Gagal memperbarui profil akun.');
      return;
    }

    refreshSessionUser(toAuthUser(res.affectedUser));
    showToast('success', 'Profil akun Anda berhasil diperbarui.');
  };

  const handleSavePassword = (e: React.FormEvent) => {
    e.preventDefault();
    const res = changeOwnPassword(user, {
      currentPassword,
      newPassword,
      confirmPassword: confirmNewPassword,
    });

    if (!res.ok) {
      showToast('error', res.error ?? 'Gagal mengganti kata sandi.');
      return;
    }

    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    showToast(
      'success',
      'Kata sandi berhasil diperbarui dan langsung berlaku saat masuk berikutnya.'
    );
  };

  const handleSaveReceipt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageStoreSettings) {
      showToast(
        'error',
        'Hanya Pemilik Toko atau Admin yang dapat mengubah format struk.'
      );
      return;
    }

    const profileRes = updateStoreProfileSettings(user.storeId, {
      storeName: storeName || receiptStoreName,
      storeAddress,
      storePhone,
      storeEmail,
      storeLogoDataUrl,
    });

    if (!profileRes.ok) {
      showToast('error', profileRes.error ?? 'Gagal menyimpan data kontak toko.');
      return;
    }

    const res = updateReceiptSettings(user.storeId, {
      receiptStoreName,
      showAddressAndPhone,
      openingMessage,
      closingMessage,
      showDateTime,
      showInvoiceNumber,
      paperSize,
    });

    if (!res.ok || !res.settings) {
      showToast('error', res.error ?? 'Gagal menyimpan pengaturan struk.');
      return;
    }

    setSettings(res.settings);
    showToast(
      'success',
      `Pengaturan struk berhasil disimpan (kertas ${getReceiptPaperMeta(paperSize).shortLabel}).`
    );
  };

  const sampleReceiptTransaction = useMemo<SaleTransaction>(
    () => ({
      id: 'sample-preview-receipt',
      invoiceNumber: 'TRX-CONTOH-01',
      createdAt: new Date().toISOString(),
      items: [
        {
          productId: 'sample-1',
          code: 'SMP-001',
          name: 'Kopi Susu Gula Aren',
          price: 18000,
          quantity: 2,
          subtotal: 36000,
        },
        {
          productId: 'sample-2',
          code: 'SMP-002',
          name: 'Roti Bakar Cokelat',
          price: 14000,
          quantity: 1,
          subtotal: 14000,
        },
      ],
      subtotalAmount: 50000,
      discountAmount: 5000,
      totalAmount: 45000,
      paymentMethod: 'Tunai',
      paidAmount: 50000,
      changeAmount: 5000,
      cashierName: user.displayName || 'Kasir',
      cashierEmail: user.email,
      status: 'Selesai',
    }),
    [user.displayName, user.email]
  );

  const handleSaveStock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageStoreSettings) {
      showToast(
        'error',
        'Hanya Pemilik Toko atau Admin yang dapat mengubah batas stok.'
      );
      return;
    }

    const res = updateStockAlertSettings(user.storeId, {
      minStockThreshold: Number(minThresholdText),
      alertLowStock,
      alertOutOfStock,
    });

    if (!res.ok || !res.settings) {
      showToast('error', res.error ?? 'Gagal menyimpan pengaturan stok.');
      return;
    }

    setSettings(res.settings);
    showToast(
      'success',
      `Pengaturan stok disimpan. Batas minimum saat ini ${res.settings.stock.minStockThreshold} unit.`
    );
  };

  const handleSaveDisplay = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateDisplaySettings(user.storeId, {
      theme: themeMode,
      uiScale,
    });
    setSettings(res.settings);
    showToast('success', 'Pengaturan tampilan berhasil diterapkan dan disimpan.');
  };

  const handleSaveNotifications = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageStoreSettings) {
      showToast(
        'error',
        'Hanya Pemilik Toko atau Admin yang dapat mengubah notifikasi toko.'
      );
      return;
    }

    const res = updateNotificationSettings(user.storeId, {
      notifyTransaction,
      notifyLowStock,
      notifyOutOfStock,
    });
    setSettings(res.settings);
    showToast('success', 'Pengaturan notifikasi berhasil disimpan.');
  };

  const handleSaveSecurity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageStoreSettings) {
      showToast(
        'error',
        'Hanya Pemilik Toko atau Admin yang dapat mengubah aturan sesi keamanan toko.'
      );
      return;
    }

    const res = updateSecuritySettings(user.storeId, {
      keepLoggedIn,
      autoLogoutMinutes,
      strictStoreIsolation: true,
    });
    setSettings(res.settings);
    showToast('success', 'Pengaturan keamanan & sesi login berhasil disimpan.');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-8">
      {/* Header Halaman Pengaturan */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#134E3A] mb-1">
            <Store className="w-3.5 h-3.5 text-[#C89B3C]" />
            <span>{settings.storeProfile.storeName}</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-neutral-900">
            Pengaturan Aplikasi
          </h2>
          <p className="text-sm text-neutral-600 mt-1">
            Atur identitas toko, akun pribadi, struk kasir, stok, tampilan, notifikasi, dan keamanan.
          </p>
        </div>

        <div className="text-xs text-neutral-500 bg-white border border-neutral-200 rounded-xl px-3.5 py-2.5 self-start sm:self-auto">
          ID Toko:{' '}
          <span className="font-mono font-semibold text-neutral-800">
            {user.storeId}
          </span>
        </div>
      </section>

      {/* Notifikasi Berhasil / Gagal */}
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3 text-sm flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'border-[#134E3A]/30 bg-[#ECFDF5] text-[#134E3A]'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span className="font-medium">{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Tutup pemberitahuan"
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Navigasi Bagian Pengaturan (8 Kategori) */}
        <aside className="lg:col-span-4 xl:col-span-3 rounded-2xl bg-white border border-neutral-200 p-2.5">
          <nav
            aria-label="Kategori Pengaturan"
            className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-1.5"
          >
            {SETTINGS_NAV_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isActive = activeTab === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(opt.id);
                    setFeedback(null);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full min-h-[46px] px-3 py-2.5 rounded-xl text-left flex items-center gap-3 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#134E3A] text-white'
                      : 'text-neutral-700 hover:bg-[#F5F7F6]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#E5C16C]' : 'text-[#134E3A]'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold truncate">
                      {opt.label}
                    </p>
                    <p
                      className={`text-[11px] truncate hidden lg:block ${
                        isActive ? 'text-white/75' : 'text-neutral-500'
                      }`}
                    >
                      {opt.shortDesc}
                    </p>
                  </div>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Konten Utama Bagian Terpilih */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-6">
          {/* 1. PENGATURAN TOKO */}
          {activeTab === 'toko' && (
            <form
              onSubmit={handleSaveStoreProfile}
              className="rounded-2xl bg-white border border-neutral-200 p-5 sm:p-6 space-y-5"
            >
              <div className="pb-4 border-b border-neutral-200 flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-neutral-900">
                    1. Pengaturan Toko
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
                    Identitas ini tersimpan terpisah khusus untuk toko Anda dan tampil pada struk.
                  </p>
                </div>
                {!canManageStoreSettings && (
                  <span className="text-xs font-semibold text-[#8A6518] bg-[#FDF9EE] border border-[#C89B3C]/40 px-2.5 py-1 rounded-lg inline-flex items-center gap-1 shrink-0">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Hanya Lihat</span>
                  </span>
                )}
              </div>

              {/* Logo Toko */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl bg-[#F5F7F6] border border-neutral-200">
                <div className="w-20 h-20 rounded-xl bg-white border border-neutral-200 flex items-center justify-center overflow-hidden shrink-0">
                  {storeLogoDataUrl ? (
                    <img
                      src={storeLogoDataUrl}
                      alt="Logo Toko"
                      className="w-full h-full object-contain p-1.5"
                    />
                  ) : (
                    <Store className="w-8 h-8 text-[#134E3A]" />
                  )}
                </div>

                <div className="space-y-2 flex-1">
                  <p className="text-sm font-semibold text-neutral-900">
                    Logo Toko
                  </p>
                  <p className="text-xs text-neutral-600">
                    Format PNG, JPG, atau WebP. Gambar otomatis diperkecil agar ringan di perangkat.
                  </p>
                  {canManageStoreSettings && (
                    <div className="flex flex-wrap gap-2">
                      <input
                        ref={storeLogoInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleStoreLogoUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => storeLogoInputRef.current?.click()}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white border border-neutral-300 hover:bg-neutral-50 text-xs font-semibold text-neutral-800 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#134E3A]" />
                        <span>Unggah Logo</span>
                      </button>
                      {storeLogoDataUrl && (
                        <button
                          type="button"
                          onClick={() => setStoreLogoDataUrl('')}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 hover:bg-red-100 text-xs font-semibold text-red-700 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus Logo</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="setting-store-name"
                    className="block text-sm font-medium text-neutral-800 mb-1.5"
                  >
                    Nama Toko
                  </label>
                  <input
                    id="setting-store-name"
                    type="text"
                    required
                    disabled={!canManageStoreSettings}
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="Contoh: Toko Berkah Jaya"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:border-[#134E3A] focus:outline-none disabled:opacity-70"
                  />
                </div>

                <div>
                  <label
                    htmlFor="setting-store-phone"
                    className="block text-sm font-medium text-neutral-800 mb-1.5"
                  >
                    Nomor Telepon Toko
                  </label>
                  <input
                    id="setting-store-phone"
                    type="tel"
                    disabled={!canManageStoreSettings}
                    value={storePhone}
                    onChange={(e) => setStorePhone(e.target.value)}
                    placeholder="0812-3456-7890"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm font-mono tabular-nums focus:border-[#134E3A] focus:outline-none disabled:opacity-70"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="setting-store-email"
                  className="block text-sm font-medium text-neutral-800 mb-1.5"
                >
                  Email Toko
                </label>
                <input
                  id="setting-store-email"
                  type="email"
                  disabled={!canManageStoreSettings}
                  value={storeEmail}
                  onChange={(e) => setStoreEmail(e.target.value)}
                  placeholder="toko@contoh.id"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:border-[#134E3A] focus:outline-none disabled:opacity-70"
                />
              </div>

              <div>
                <label
                  htmlFor="setting-store-address"
                  className="block text-sm font-medium text-neutral-800 mb-1.5"
                >
                  Alamat Toko
                </label>
                <textarea
                  id="setting-store-address"
                  rows={3}
                  disabled={!canManageStoreSettings}
                  value={storeAddress}
                  onChange={(e) => setStoreAddress(e.target.value)}
                  placeholder="Masukkan alamat lengkap toko"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:border-[#134E3A] focus:outline-none disabled:opacity-70"
                />
              </div>

              {canManageStoreSettings && (
                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4 text-[#E5C16C]" />
                    <span>Simpan Informasi Toko</span>
                  </button>
                </div>
              )}
            </form>
          )}

          {/* 2. PENGATURAN AKUN */}
          {activeTab === 'akun' && (
            <div className="space-y-6">
              {/* Form Profil Pengguna */}
              <form
                onSubmit={handleSaveAccountProfile}
                className="rounded-2xl bg-white border border-neutral-200 p-5 sm:p-6 space-y-5"
              >
                <div className="pb-4 border-b border-neutral-200">
                  <h3 className="font-display text-lg font-bold text-neutral-900">
                    2. Pengaturan Akun
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
                    Perbarui nama tampilan, nomor telepon, dan foto profil akun Anda.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl bg-[#F5F7F6] border border-neutral-200">
                  <div className="w-20 h-20 rounded-full bg-[#134E3A] text-white flex items-center justify-center overflow-hidden shrink-0 border-2 border-[#C89B3C]/60">
                    {avatarDataUrl ? (
                      <img
                        src={avatarDataUrl}
                        alt={profileName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-display text-xl font-bold">
                        {profileName.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>

                  <div className="space-y-2 flex-1">
                    <p className="text-sm font-semibold text-neutral-900">
                      Foto Profil Akun
                    </p>
                    <p className="text-xs text-neutral-600">
                      Ditampilkan pada bilah navigasi samping serta bagian atas layar.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <input
                        ref={avatarInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => avatarInputRef.current?.click()}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white border border-neutral-300 hover:bg-neutral-50 text-xs font-semibold text-neutral-800 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#134E3A]" />
                        <span>Pilih Foto</span>
                      </button>
                      {avatarDataUrl && (
                        <button
                          type="button"
                          onClick={() => setAvatarDataUrl('')}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 hover:bg-red-100 text-xs font-semibold text-red-700 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus Foto</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="account-email"
                      className="block text-sm font-medium text-neutral-800 mb-1.5"
                    >
                      Email Akun
                    </label>
                    <input
                      id="account-email"
                      type="email"
                      readOnly
                      value={user.email}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-200 bg-[#F5F7F6] text-sm text-neutral-600"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="account-role"
                      className="block text-sm font-medium text-neutral-800 mb-1.5"
                    >
                      Jabatan Aktif
                    </label>
                    <input
                      id="account-role"
                      type="text"
                      readOnly
                      value={user.role}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-200 bg-[#F5F7F6] text-sm font-semibold text-[#134E3A]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="account-fullname"
                      className="block text-sm font-medium text-neutral-800 mb-1.5"
                    >
                      Nama Lengkap
                    </label>
                    <input
                      id="account-fullname"
                      type="text"
                      required
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:border-[#134E3A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="account-phone"
                      className="block text-sm font-medium text-neutral-800 mb-1.5"
                    >
                      Nomor Telepon / HP
                    </label>
                    <input
                      id="account-phone"
                      type="tel"
                      required
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      placeholder="081234567890"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm font-mono tabular-nums focus:border-[#134E3A] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4 text-[#E5C16C]" />
                    <span>Simpan Profil Akun</span>
                  </button>
                </div>
              </form>

              {/* Form Ubah Kata Sandi */}
              <form
                onSubmit={handleSavePassword}
                className="rounded-2xl bg-white border border-neutral-200 p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-neutral-200">
                  <div>
                    <h4 className="font-display text-base font-bold text-neutral-900">
                      Ubah Kata Sandi
                    </h4>
                    <p className="text-xs text-neutral-600 mt-0.5">
                      Ganti kata sandi secara berkala untuk menjaga keamanan akses.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPasswords((prev) => !prev)}
                    className="text-xs font-semibold text-[#134E3A] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    {showPasswords ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Sembunyikan</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Tampilkan</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="pwd-current"
                      className="block text-xs font-medium text-neutral-700 mb-1.5"
                    >
                      Kata Sandi Saat Ini
                    </label>
                    <input
                      id="pwd-current"
                      type={showPasswords ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Masukkan sandi lama"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:border-[#134E3A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="pwd-new"
                      className="block text-xs font-medium text-neutral-700 mb-1.5"
                    >
                      Kata Sandi Baru
                    </label>
                    <input
                      id="pwd-new"
                      type={showPasswords ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:border-[#134E3A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="pwd-confirm"
                      className="block text-xs font-medium text-neutral-700 mb-1.5"
                    >
                      Konfirmasi Sandi Baru
                    </label>
                    <input
                      id="pwd-confirm"
                      type={showPasswords ? 'text' : 'password'}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Ulangi sandi baru"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:border-[#134E3A] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4 text-[#E5C16C]" />
                    <span>Perbarui Kata Sandi</span>
                  </button>
                </div>
              </form>

              {/* Keluar Akun */}
              <section className="rounded-2xl bg-white border border-red-200 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h4 className="font-display text-base font-bold text-neutral-900">
                    Keluar dari Akun
                  </h4>
                  <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
                    Akhiri sesi masuk di perangkat ini setelah selesai bertugas.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Keluar (Logout)</span>
                </button>
              </section>
            </div>
          )}

          {/* 3. PENGATURAN STRUK */}
          {activeTab === 'struk' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleSaveReceipt}
                className="xl:col-span-7 rounded-2xl bg-white border border-neutral-200 p-5 sm:p-6 space-y-4"
              >
                <div className="pb-3 border-b border-neutral-200 flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-neutral-900">
                      3. Pengaturan Struk
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
                      Perubahan otomatis diterapkan saat mencetak struk di halaman Kasir &amp; Riwayat Transaksi.
                    </p>
                  </div>
                  {!canManageStoreSettings && (
                    <span className="text-xs font-semibold text-[#8A6518] bg-[#FDF9EE] border border-[#C89B3C]/40 px-2.5 py-1 rounded-lg shrink-0">
                      Hanya Lihat
                    </span>
                  )}
                </div>

                {/* Pilihan Ukuran Kertas */}
                <div className="space-y-2">
                  <span className="block text-sm font-medium text-neutral-800">
                    Ukuran Kertas Struk
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {RECEIPT_PAPER_OPTIONS.map((opt) => {
                      const active = paperSize === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={!canManageStoreSettings}
                          onClick={() => setPaperSize(opt.id)}
                          aria-pressed={active}
                          className={`min-h-[60px] p-3 rounded-xl border text-left transition-colors cursor-pointer disabled:opacity-70 ${
                            active
                              ? 'border-[#134E3A] bg-[#ECFDF5] text-[#134E3A]'
                              : 'border-neutral-200 bg-[#F5F7F6] text-neutral-800 hover:bg-neutral-200/60'
                          }`}
                        >
                          <p className="text-sm font-bold">{opt.label}</p>
                          <p className="text-[11px] text-neutral-600 mt-0.5 leading-snug">
                            {opt.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Logo Toko pada Struk */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3.5 rounded-xl bg-[#F5F7F6] border border-neutral-200">
                  <div className="w-14 h-14 rounded-xl bg-white border border-neutral-200 flex items-center justify-center overflow-hidden shrink-0">
                    {storeLogoDataUrl ? (
                      <img
                        src={storeLogoDataUrl}
                        alt="Logo pada struk"
                        className="w-full h-full object-contain p-1"
                      />
                    ) : (
                      <Store className="w-6 h-6 text-[#134E3A]" />
                    )}
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <p className="text-sm font-semibold text-neutral-900">
                      Logo Toko pada Struk
                    </p>
                    <p className="text-[11px] text-neutral-600">
                      Tersinkron ke identitas toko serta berkas PDF struk.
                    </p>
                    {canManageStoreSettings && (
                      <div className="flex flex-wrap gap-2">
                        <input
                          ref={receiptLogoInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleStoreLogoUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => receiptLogoInputRef.current?.click()}
                          className="min-h-[34px] px-3 py-1 rounded-lg bg-white border border-neutral-300 hover:bg-neutral-50 text-xs font-semibold text-neutral-800 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5 text-[#134E3A]" />
                          <span>Pilih Logo</span>
                        </button>
                        {storeLogoDataUrl && (
                          <button
                            type="button"
                            onClick={() => setStoreLogoDataUrl('')}
                            className="min-h-[34px] px-3 py-1 rounded-lg bg-red-50 border border-red-200 hover:bg-red-100 text-xs font-semibold text-red-700 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="receipt-store-name"
                      className="block text-sm font-medium text-neutral-800 mb-1.5"
                    >
                      Nama Toko pada Struk
                    </label>
                    <input
                      id="receipt-store-name"
                      type="text"
                      required
                      disabled={!canManageStoreSettings}
                      value={receiptStoreName}
                      onChange={(e) => setReceiptStoreName(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:border-[#134E3A] focus:outline-none disabled:opacity-70"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="receipt-store-phone"
                      className="block text-sm font-medium text-neutral-800 mb-1.5"
                    >
                      Nomor Telepon Toko
                    </label>
                    <input
                      id="receipt-store-phone"
                      type="tel"
                      disabled={!canManageStoreSettings}
                      value={storePhone}
                      onChange={(e) => setStorePhone(e.target.value)}
                      placeholder="0812-3456-7890"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm font-mono tabular-nums focus:border-[#134E3A] focus:outline-none disabled:opacity-70"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="receipt-store-address"
                    className="block text-sm font-medium text-neutral-800 mb-1.5"
                  >
                    Alamat Toko
                  </label>
                  <input
                    id="receipt-store-address"
                    type="text"
                    disabled={!canManageStoreSettings}
                    value={storeAddress}
                    onChange={(e) => setStoreAddress(e.target.value)}
                    placeholder="Contoh: Jl. Merdeka No. 12, Jakarta"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:border-[#134E3A] focus:outline-none disabled:opacity-70"
                  />
                </div>

                <div>
                  <label
                    htmlFor="receipt-opening"
                    className="block text-sm font-medium text-neutral-800 mb-1.5"
                  >
                    Pesan Pembuka Struk
                  </label>
                  <input
                    id="receipt-opening"
                    type="text"
                    disabled={!canManageStoreSettings}
                    value={openingMessage}
                    onChange={(e) => setOpeningMessage(e.target.value)}
                    placeholder="Contoh: Selamat Datang · Belanja Hemat"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:border-[#134E3A] focus:outline-none disabled:opacity-70"
                  />
                </div>

                <div>
                  <label
                    htmlFor="receipt-closing"
                    className="block text-sm font-medium text-neutral-800 mb-1.5"
                  >
                    Pesan Penutup Struk
                  </label>
                  <textarea
                    id="receipt-closing"
                    rows={2}
                    disabled={!canManageStoreSettings}
                    value={closingMessage}
                    onChange={(e) => setClosingMessage(e.target.value)}
                    placeholder="Contoh: Terima kasih telah berbelanja!"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:border-[#134E3A] focus:outline-none disabled:opacity-70"
                  />
                </div>

                <div className="space-y-2.5 pt-2">
                  <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F5F7F6] border border-neutral-200 cursor-pointer">
                    <span className="text-sm font-medium text-neutral-800">
                      Tampilkan Alamat &amp; Nomor Telepon Toko
                    </span>
                    <input
                      type="checkbox"
                      disabled={!canManageStoreSettings}
                      checked={showAddressAndPhone}
                      onChange={(e) => setShowAddressAndPhone(e.target.checked)}
                      className="w-5 h-5 accent-[#134E3A] cursor-pointer"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F5F7F6] border border-neutral-200 cursor-pointer">
                    <span className="text-sm font-medium text-neutral-800">
                      Tampilkan Tanggal &amp; Waktu Transaksi
                    </span>
                    <input
                      type="checkbox"
                      disabled={!canManageStoreSettings}
                      checked={showDateTime}
                      onChange={(e) => setShowDateTime(e.target.checked)}
                      className="w-5 h-5 accent-[#134E3A] cursor-pointer"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F5F7F6] border border-neutral-200 cursor-pointer">
                    <span className="text-sm font-medium text-neutral-800">
                      Tampilkan Nomor Transaksi (Invoice)
                    </span>
                    <input
                      type="checkbox"
                      disabled={!canManageStoreSettings}
                      checked={showInvoiceNumber}
                      onChange={(e) => setShowInvoiceNumber(e.target.checked)}
                      className="w-5 h-5 accent-[#134E3A] cursor-pointer"
                    />
                  </label>
                </div>

                <div className="pt-2 flex flex-wrap justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPreviewSampleOpen(true)}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#134E3A] bg-white hover:bg-[#F5F7F6] text-[#134E3A] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-[#C89B3C]" />
                    <span>Uji Cetak / PDF</span>
                  </button>
                  {canManageStoreSettings && (
                    <button
                      type="submit"
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Save className="w-4 h-4 text-[#E5C16C]" />
                      <span>Simpan Pengaturan Struk</span>
                    </button>
                  )}
                </div>
              </form>

              {/* Pratinjau Langsung Struk sesuai Ukuran Kertas */}
              <div className="xl:col-span-5 rounded-2xl bg-white border border-neutral-200 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wide">
                    Pratinjau Tampilan Struk
                  </p>
                  <span className="text-[11px] font-semibold text-[#134E3A] bg-[#ECFDF5] border border-[#134E3A]/20 px-2 py-0.5 rounded-md">
                    {getReceiptPaperMeta(paperSize).label}
                  </span>
                </div>

                <div className="rounded-xl bg-[#F5F7F6] p-3.5 overflow-x-auto">
                  <div
                    className={`mx-auto w-full ${getReceiptPaperMeta(paperSize).previewMaxWidthClass} rounded-lg border border-dashed border-neutral-300 bg-white ${
                      paperSize === '58mm' ? 'p-3 text-[11px]' : 'p-4 text-xs'
                    } space-y-2.5 text-neutral-800`}
                  >
                    <div className="text-center space-y-0.5 pb-2.5 border-b border-dashed border-neutral-300">
                      {storeLogoDataUrl && (
                        <img
                          src={storeLogoDataUrl}
                          alt="Pratinjau Logo"
                          className="w-9 h-9 object-contain mx-auto mb-1"
                        />
                      )}
                      <p className="font-display text-base font-extrabold text-[#134E3A]">
                        {receiptStoreName || storeName}
                      </p>
                      {showAddressAndPhone && (
                        <>
                          {storeAddress && (
                            <p className="text-[11px] text-neutral-600">
                              {storeAddress}
                            </p>
                          )}
                          {storePhone && (
                            <p className="text-[11px] text-neutral-600 font-mono">
                              Telp: {storePhone}
                            </p>
                          )}
                        </>
                      )}
                      {openingMessage && (
                        <p className="text-[11px] text-neutral-500 pt-0.5">
                          {openingMessage}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1 pb-2 border-b border-dashed border-neutral-300 text-[11px]">
                      {showInvoiceNumber && (
                        <div className="flex justify-between">
                          <span className="text-neutral-500">No. Transaksi</span>
                          <span className="font-mono font-bold">TRX-CONTOH-01</span>
                        </div>
                      )}
                      {showDateTime && (
                        <div className="flex justify-between">
                          <span className="text-neutral-500">Tanggal &amp; Waktu</span>
                          <span>18 Des 2026, 10:30</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-neutral-500">Kasir</span>
                        <span>{user.displayName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-500">Metode Bayar</span>
                        <span>Tunai</span>
                      </div>
                    </div>

                    <div className="space-y-1.5 pb-2 border-b border-dashed border-neutral-300 text-[11px]">
                      <div>
                        <p className="font-medium text-neutral-900">
                          Kopi Susu Gula Aren
                        </p>
                        <div className="flex justify-between font-mono tabular-nums text-neutral-600">
                          <span>2 × {formatRupiah(18000)}</span>
                          <span className="font-semibold text-neutral-900">
                            {formatRupiah(36000)}
                          </span>
                        </div>
                      </div>
                      <div>
                        <p className="font-medium text-neutral-900">
                          Roti Bakar Cokelat
                        </p>
                        <div className="flex justify-between font-mono tabular-nums text-neutral-600">
                          <span>1 × {formatRupiah(14000)}</span>
                          <span className="font-semibold text-neutral-900">
                            {formatRupiah(14000)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1 text-[11px]">
                      <div className="flex justify-between text-neutral-600">
                        <span>Subtotal</span>
                        <span className="font-mono tabular-nums">
                          {formatRupiah(50000)}
                        </span>
                      </div>
                      <div className="flex justify-between text-amber-700">
                        <span>Diskon</span>
                        <span className="font-mono tabular-nums">
                          -{formatRupiah(5000)}
                        </span>
                      </div>
                      <div className="flex justify-between font-bold text-[#134E3A] text-xs pt-0.5">
                        <span>Total Belanja</span>
                        <span className="font-mono tabular-nums">
                          {formatRupiah(45000)}
                        </span>
                      </div>
                      <div className="flex justify-between text-neutral-700">
                        <span>Uang Pembayaran</span>
                        <span className="font-mono tabular-nums">
                          {formatRupiah(50000)}
                        </span>
                      </div>
                      <div className="flex justify-between font-semibold text-neutral-900">
                        <span>Uang Kembalian</span>
                        <span className="font-mono tabular-nums">
                          {formatRupiah(5000)}
                        </span>
                      </div>
                    </div>

                    <p className="text-center text-[11px] text-neutral-500 pt-2 border-t border-dashed border-neutral-300">
                      {closingMessage || 'Terima kasih telah berbelanja.'}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-neutral-500">
                  Tombol Uji Cetak langsung memakai draf tampilan di atas; tekan Simpan agar pengaturan berlaku di halaman Kasir dan Riwayat Transaksi.
                </p>
              </div>
            </div>
          )}

          {/* 4. PENGATURAN STOK */}
          {activeTab === 'stok' && (
            <form
              onSubmit={handleSaveStock}
              className="rounded-2xl bg-white border border-neutral-200 p-5 sm:p-6 space-y-5"
            >
              <div className="pb-4 border-b border-neutral-200 flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-neutral-900">
                    4. Pengaturan Stok
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
                    Atur ambang batas peringatan persediaan yang tersinkron ke Dashboard, Produk, dan Kasir.
                  </p>
                </div>
                {!canManageStoreSettings && (
                  <span className="text-xs font-semibold text-[#8A6518] bg-[#FDF9EE] border border-[#C89B3C]/40 px-2.5 py-1 rounded-lg shrink-0">
                    Hanya Lihat
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <div>
                  <label
                    htmlFor="setting-min-stock"
                    className="block text-sm font-medium text-neutral-800 mb-1.5"
                  >
                    Batas Minimum Stok Barang (Unit)
                  </label>
                  <input
                    id="setting-min-stock"
                    type="number"
                    min={1}
                    max={9999}
                    disabled={!canManageStoreSettings}
                    value={minThresholdText}
                    onChange={(e) => setMinThresholdText(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-300 font-mono text-sm font-semibold tabular-nums focus:border-[#134E3A] focus:outline-none disabled:opacity-70"
                  />
                </div>

                {canManageStoreSettings && (
                  <div className="flex flex-wrap gap-2">
                    {[3, 5, 10, 15].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setMinThresholdText(String(preset))}
                        className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                          Number(minThresholdText) === preset
                            ? 'bg-[#134E3A] text-white border-[#134E3A]'
                            : 'bg-[#F5F7F6] text-neutral-700 border-neutral-200 hover:bg-neutral-200/70'
                        }`}
                      >
                        {preset} unit
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-[#F5F7F6] border border-neutral-200 text-xs">
                <div>
                  <p className="text-neutral-500">Produk Menipis (1–{parsedThresholdPreview})</p>
                  <p className="font-display text-lg font-bold text-amber-700 mt-0.5 tabular-nums">
                    {stockSummaryPreview.lowStockCount} produk
                  </p>
                </div>
                <div>
                  <p className="text-neutral-500">Produk Habis (0 unit)</p>
                  <p className="font-display text-lg font-bold text-red-700 mt-0.5 tabular-nums">
                    {stockSummaryPreview.outOfStockCount} produk
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F5F7F6] border border-neutral-200 cursor-pointer">
                  <div>
                    <p className="text-sm font-medium text-neutral-900">
                      Peringatan Saat Stok Hampir Habis
                    </p>
                    <p className="text-xs text-neutral-600">
                      Tandai warna kuning/oranye ketika jumlah mencapai batas minimum.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    disabled={!canManageStoreSettings}
                    checked={alertLowStock}
                    onChange={(e) => setAlertLowStock(e.target.checked)}
                    className="w-5 h-5 accent-[#134E3A] cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F5F7F6] border border-neutral-200 cursor-pointer">
                  <div>
                    <p className="text-sm font-medium text-neutral-900">
                      Peringatan Saat Stok Habis
                    </p>
                    <p className="text-xs text-neutral-600">
                      Tampilkan status HABIS merah dan cegah barang diproses di kasir.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    disabled={!canManageStoreSettings}
                    checked={alertOutOfStock}
                    onChange={(e) => setAlertOutOfStock(e.target.checked)}
                    className="w-5 h-5 accent-[#134E3A] cursor-pointer"
                  />
                </label>
              </div>

              {canManageStoreSettings && (
                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4 text-[#E5C16C]" />
                    <span>Simpan Pengaturan Stok</span>
                  </button>
                </div>
              )}
            </form>
          )}

          {/* 5. PENGATURAN TAMPILAN */}
          {activeTab === 'tampilan' && (
            <form
              onSubmit={handleSaveDisplay}
              className="rounded-2xl bg-white border border-neutral-200 p-5 sm:p-6 space-y-5"
            >
              <div className="pb-4 border-b border-neutral-200">
                <h3 className="font-display text-lg font-bold text-neutral-900">
                  5. Pengaturan Tampilan
                </h3>
                <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
                  Sesuaikan tema warna, ukuran tulisan, serta bahasa utama antarmuka.
                </p>
              </div>

              <div className="space-y-2.5">
                <p className="text-sm font-medium text-neutral-800">
                  Pilihan Tema Warna
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setThemeMode('terang')}
                    className={`p-4 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                      themeMode === 'terang'
                        ? 'border-[#134E3A] bg-[#ECFDF5]/60'
                        : 'border-neutral-200 bg-[#F5F7F6]/60 hover:bg-[#F5F7F6]'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-white border border-neutral-200 flex items-center justify-center text-[#C89B3C] shrink-0">
                      <Sun className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-neutral-900">
                        Tema Terang
                      </p>
                      <p className="text-xs text-neutral-600">
                        Latar putih bersih &amp; hijau tua KASIRKU
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setThemeMode('gelap')}
                    className={`p-4 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                      themeMode === 'gelap'
                        ? 'border-[#134E3A] bg-[#ECFDF5]/60'
                        : 'border-neutral-200 bg-[#F5F7F6]/60 hover:bg-[#F5F7F6]'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#134E3A] text-[#E5C16C] flex items-center justify-center shrink-0">
                      <Moon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-neutral-900">
                        Tema Gelap
                      </p>
                      <p className="text-xs text-neutral-600">
                        Nyaman di ruangan redup &amp; hemat silau
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-sm font-medium text-neutral-800">
                  Ukuran Tampilan &amp; Teks
                </p>
                <div className="grid grid-cols-3 gap-3">
                  {(
                    [
                      { id: 'kecil', label: 'Kecil', desc: 'Padat' },
                      { id: 'normal', label: 'Normal', desc: 'Standar' },
                      { id: 'besar', label: 'Besar', desc: 'Mudah dibaca' },
                    ] as const
                  ).map((scaleOpt) => (
                    <button
                      key={scaleOpt.id}
                      type="button"
                      onClick={() => setUiScale(scaleOpt.id)}
                      className={`p-3.5 rounded-xl border text-center transition-colors cursor-pointer ${
                        uiScale === scaleOpt.id
                          ? 'border-[#134E3A] bg-[#134E3A] text-white'
                          : 'border-neutral-200 bg-[#F5F7F6] text-neutral-800 hover:bg-neutral-200/70'
                      }`}
                    >
                      <p className="text-sm font-bold">{scaleOpt.label}</p>
                      <p
                        className={`text-[11px] mt-0.5 ${
                          uiScale === scaleOpt.id
                            ? 'text-white/80'
                            : 'text-neutral-500'
                        }`}
                      >
                        {scaleOpt.desc}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F5F7F6] border border-neutral-200 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-neutral-900">
                    Bahasa Utama Antarmuka
                  </p>
                  <p className="text-xs text-neutral-600 mt-0.5">
                    Seluruh menu, struk, dan laporan menggunakan Bahasa Indonesia.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-lg bg-[#134E3A]/10 text-[#134E3A] text-xs font-semibold shrink-0">
                  Bahasa Indonesia
                </span>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4 text-[#E5C16C]" />
                  <span>Simpan Pengaturan Tampilan</span>
                </button>
              </div>
            </form>
          )}

          {/* 6. PENGATURAN NOTIFIKASI */}
          {activeTab === 'notifikasi' && (
            <form
              onSubmit={handleSaveNotifications}
              className="rounded-2xl bg-white border border-neutral-200 p-5 sm:p-6 space-y-5"
            >
              <div className="pb-4 border-b border-neutral-200 flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-neutral-900">
                    6. Pengaturan Notifikasi
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
                    Aktifkan atau nonaktifkan jenis pemberitahuan penting di dalam toko.
                  </p>
                </div>
                {!canManageStoreSettings && (
                  <span className="text-xs font-semibold text-[#8A6518] bg-[#FDF9EE] border border-[#C89B3C]/40 px-2.5 py-1 rounded-lg shrink-0">
                    Hanya Lihat
                  </span>
                )}
              </div>

              <div className="space-y-3">
                <label className="flex items-center justify-between gap-3 p-4 rounded-xl bg-[#F5F7F6] border border-neutral-200 cursor-pointer">
                  <div>
                    <p className="text-sm font-semibold text-neutral-900">
                      Pemberitahuan Transaksi Penjualan
                    </p>
                    <p className="text-xs text-neutral-600 mt-0.5">
                      Tampilkan konfirmasi beserta struk segera setelah pembayaran selesai.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    disabled={!canManageStoreSettings}
                    checked={notifyTransaction}
                    onChange={(e) => setNotifyTransaction(e.target.checked)}
                    className="w-5 h-5 accent-[#134E3A] cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 p-4 rounded-xl bg-[#F5F7F6] border border-neutral-200 cursor-pointer">
                  <div>
                    <p className="text-sm font-semibold text-neutral-900">
                      Pemberitahuan Stok Menipis
                    </p>
                    <p className="text-xs text-neutral-600 mt-0.5">
                      Tampilkan penghitung peringatan kuning di Dashboard saat barang menipis.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    disabled={!canManageStoreSettings}
                    checked={notifyLowStock}
                    onChange={(e) => setNotifyLowStock(e.target.checked)}
                    className="w-5 h-5 accent-[#134E3A] cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 p-4 rounded-xl bg-[#F5F7F6] border border-neutral-200 cursor-pointer">
                  <div>
                    <p className="text-sm font-semibold text-neutral-900">
                      Pemberitahuan Stok Habis
                    </p>
                    <p className="text-xs text-neutral-600 mt-0.5">
                      Tampilkan peringatan merah di Dashboard &amp; stok ketika unit tersisa 0.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    disabled={!canManageStoreSettings}
                    checked={notifyOutOfStock}
                    onChange={(e) => setNotifyOutOfStock(e.target.checked)}
                    className="w-5 h-5 accent-[#134E3A] cursor-pointer"
                  />
                </label>
              </div>

              {canManageStoreSettings && (
                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4 text-[#E5C16C]" />
                    <span>Simpan Pengaturan Notifikasi</span>
                  </button>
                </div>
              )}
            </form>
          )}

          {/* 7. PENGATURAN KEAMANAN */}
          {activeTab === 'keamanan' && (
            <form
              onSubmit={handleSaveSecurity}
              className="rounded-2xl bg-white border border-neutral-200 p-5 sm:p-6 space-y-5"
            >
              <div className="pb-4 border-b border-neutral-200 flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-neutral-900">
                    7. Pengaturan Keamanan
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
                    Atur ketahanan sesi login serta perlindungan akses data antar toko.
                  </p>
                </div>
                {!canManageStoreSettings && (
                  <span className="text-xs font-semibold text-[#8A6518] bg-[#FDF9EE] border border-[#C89B3C]/40 px-2.5 py-1 rounded-lg shrink-0">
                    Hanya Lihat
                  </span>
                )}
              </div>

              <label className="flex items-center justify-between gap-3 p-4 rounded-xl bg-[#F5F7F6] border border-neutral-200 cursor-pointer">
                <div>
                  <p className="text-sm font-semibold text-neutral-900">
                    Tetap Login Saat Aplikasi Dibuka Kembali
                  </p>
                  <p className="text-xs text-neutral-600 mt-0.5">
                    Jika dimatikan, pengguna diminta masuk ulang setiap kali membuka jendela atau tab baru.
                  </p>
                </div>
                <input
                  type="checkbox"
                  disabled={!canManageStoreSettings}
                  checked={keepLoggedIn}
                  onChange={(e) => setKeepLoggedIn(e.target.checked)}
                  className="w-5 h-5 accent-[#134E3A] cursor-pointer"
                />
              </label>

              <div>
                <label
                  htmlFor="security-auto-logout"
                  className="block text-sm font-medium text-neutral-800 mb-1.5"
                >
                  Keluar Otomatis Jika Tidak Ada Aktivitas
                </label>
                <select
                  id="security-auto-logout"
                  disabled={!canManageStoreSettings}
                  value={autoLogoutMinutes}
                  onChange={(e) =>
                    setAutoLogoutMinutes(
                      Number(e.target.value) as AutoLogoutOption
                    )
                  }
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-300 bg-white text-sm focus:border-[#134E3A] focus:outline-none disabled:opacity-70"
                >
                  <option value={0}>Jangan keluar otomatis</option>
                  <option value={15}>Setelah 15 menit tidak aktif</option>
                  <option value={30}>Setelah 30 menit tidak aktif</option>
                  <option value={60}>Setelah 60 menit tidak aktif</option>
                </select>
              </div>

              <div className="rounded-xl bg-[#ECFDF5]/60 border border-[#134E3A]/20 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#134E3A]">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Isolasi Data Toko &amp; Hak Akses Aktif</span>
                </div>
                <p className="text-xs text-neutral-700 leading-relaxed">
                  Akun Anda (<strong className="font-semibold">{user.role}</strong>)
                  hanya mengakses pengaturan serta pengguna milik{' '}
                  <strong className="font-semibold">{user.storeName}</strong> (ID:{' '}
                  <span className="font-mono">{user.storeId}</span>). Staf Kasir dan
                  Karyawan tidak dapat mengubah pengaturan toko maupun menghapus
                  akun Pemilik Toko.
                </p>
              </div>

              {canManageStoreSettings && (
                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4 text-[#E5C16C]" />
                    <span>Simpan Pengaturan Keamanan</span>
                  </button>
                </div>
              )}
            </form>
          )}

          {/* 8. INFORMASI APLIKASI */}
          {activeTab === 'tentang' && (
            <section className="rounded-2xl bg-white border border-neutral-200 p-5 sm:p-6 space-y-5">
              <div className="pb-4 border-b border-neutral-200">
                <h3 className="font-display text-lg font-bold text-neutral-900">
                  8. Informasi Aplikasi
                </h3>
                <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
                  Detail versi dan identitas resmi sistem KASIRKU.
                </p>
              </div>

              <div className="rounded-2xl bg-[#134E3A] text-white p-6 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-display text-2xl font-extrabold tracking-tight">
                    KASIR<span className="text-[#C89B3C]">KU</span>
                  </span>
                  <span className="px-3 py-1 rounded-lg bg-white/15 font-mono text-xs font-semibold text-[#E5C16C]">
                    {APP_IDENTITY.version}
                  </span>
                </div>
                <p className="text-sm text-white/85">{APP_IDENTITY.type}</p>
                <p className="text-xs text-white/75 leading-relaxed pt-1">
                  {APP_IDENTITY.tagline}. Membantu pemilik toko dan kasir mengelola
                  penjualan, stok barang, riwayat transaksi, laporan omzet, arus
                  keuangan, serta tim pengguna dalam mata uang Rupiah (IDR).
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="p-4 rounded-xl bg-[#F5F7F6] border border-neutral-200">
                  <p className="text-xs text-neutral-500">Nama Aplikasi</p>
                  <p className="font-semibold text-neutral-900 mt-0.5">
                    {APP_IDENTITY.name}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#F5F7F6] border border-neutral-200">
                  <p className="text-xs text-neutral-500">Versi Aplikasi</p>
                  <p className="font-mono font-semibold text-neutral-900 mt-0.5">
                    {APP_IDENTITY.version}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#F5F7F6] border border-neutral-200">
                  <p className="text-xs text-neutral-500">Mata Uang &amp; Bahasa</p>
                  <p className="font-semibold text-neutral-900 mt-0.5">
                    {APP_IDENTITY.currencyLabel} · Bahasa {APP_IDENTITY.language}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#F5F7F6] border border-neutral-200 flex items-center gap-2.5">
                  <Monitor className="w-5 h-5 text-[#134E3A] shrink-0" />
                  <div>
                    <p className="text-xs text-neutral-500">Perangkat Didukung</p>
                    <p className="font-semibold text-neutral-900 mt-0.5">
                      HP Android, Tablet, &amp; Komputer
                    </p>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 9. PUSAT BANTUAN */}
          {activeTab === 'bantuan' && <HelpCenterPage user={user} />}
        </div>
      </div>

      <ReceiptModal
        transaction={previewSampleOpen ? sampleReceiptTransaction : null}
        onClose={() => setPreviewSampleOpen(false)}
        primaryActionLabel="Tutup Pratinjau"
        settingsOverride={{
          ...settings,
          storeProfile: {
            ...settings.storeProfile,
            storeName: storeName || receiptStoreName,
            storeAddress,
            storePhone,
            storeEmail,
            storeLogoDataUrl,
          },
          receipt: {
            receiptStoreName,
            showAddressAndPhone,
            openingMessage,
            closingMessage,
            showDateTime,
            showInvoiceNumber,
            paperSize,
          },
        }}
      />
    </div>
  );
}
