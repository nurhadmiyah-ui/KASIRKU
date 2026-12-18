import React, { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Lock,
  PackageCheck,
} from 'lucide-react';
import { APP_IDENTITY, formatRupiah, NAVIGATION_ITEMS } from '../config/appConfig';
import {
  loadMinStockThreshold,
  loadProducts,
  summarizeProducts,
} from '../services/productService';
import { loadStoreSettings } from '../services/settingsService';
import { AuthUser } from '../types/auth';
import { NavItemId } from '../types/navigation';
import { StockStatusFilter } from '../types/product';
import { NavIcon } from './NavIcon';
import { CashierPage } from './CashierPage';
import { CategoriesPage } from './CategoriesPage';
import { FinancePage } from './FinancePage';
import { ProductsPage } from './ProductsPage';
import { ReportsPage } from './ReportsPage';
import { SettingsPage } from './SettingsPage';
import { StockManagementPage } from './StockManagementPage';
import { TransactionsPage } from './TransactionsPage';
import { UserGuidePage } from './UserGuidePage';
import { UsersPage } from './UsersPage';

interface BaseModulePageProps {
  activeNav: NavItemId;
  user: AuthUser;
  onSelectNav: (id: NavItemId) => void;
}

const DASHBOARD_SHORTCUTS: NavItemId[] = [
  'kasir',
  'produk',
  'stok-barang',
  'transaksi',
  'laporan',
  'keuangan',
];

export function BaseModulePage({
  activeNav,
  user,
  onSelectNav,
}: BaseModulePageProps) {
  const [stockInitialFilter, setStockInitialFilter] =
    useState<StockStatusFilter>('semua');

  const navigateToStockWithFilter = (filter: StockStatusFilter) => {
    setStockInitialFilter(filter);
    onSelectNav('stok-barang');
  };

  if (activeNav === 'kasir') {
    return <CashierPage user={user} onOpenHistory={() => onSelectNav('transaksi')} />;
  }

  if (activeNav === 'produk') {
    return (
      <ProductsPage onOpenCategories={() => onSelectNav('kategori')} />
    );
  }

  if (activeNav === 'kategori') {
    return (
      <CategoriesPage
        user={user}
        onOpenProducts={() => onSelectNav('produk')}
      />
    );
  }

  if (activeNav === 'stok-barang') {
    return <StockManagementPage initialFilter={stockInitialFilter} />;
  }

  if (activeNav === 'transaksi') {
    return (
      <TransactionsPage
        onOpenCashier={() => onSelectNav('kasir')}
        onOpenReports={() => onSelectNav('laporan')}
      />
    );
  }

  const isOwnerOrAdmin =
    user.role === 'Pemilik Toko' || user.role === 'Admin';

  if (activeNav === 'laporan') {
    if (!isOwnerOrAdmin) {
      return (
        <div className="max-w-xl mx-auto py-8">
          <div className="rounded-2xl bg-white border border-neutral-200 p-6 sm:p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FDF9EE] border border-[#C89B3C]/40 text-[#8A6518] flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h2 className="font-display text-lg font-bold text-neutral-900">
              Akses Laporan Dibatasi
            </h2>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Halaman Laporan hanya tersedia untuk Owner (Pemilik Toko) atau
              Admin pada toko <strong>{user.storeName}</strong>.
            </p>
            <button
              type="button"
              onClick={() => onSelectNav('dashboard')}
              className="mt-2 min-h-[42px] px-4 py-2 rounded-xl bg-[#134E3A] text-white text-sm font-semibold cursor-pointer"
            >
              Kembali ke Dashboard
            </button>
          </div>
        </div>
      );
    }
    return <ReportsPage onOpenCashier={() => onSelectNav('kasir')} />;
  }

  if (activeNav === 'keuangan') {
    if (!isOwnerOrAdmin) {
      return (
        <div className="max-w-xl mx-auto py-8">
          <div className="rounded-2xl bg-white border border-neutral-200 p-6 sm:p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FDF9EE] border border-[#C89B3C]/40 text-[#8A6518] flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h2 className="font-display text-lg font-bold text-neutral-900">
              Akses Keuangan Dibatasi
            </h2>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Halaman Keuangan hanya tersedia untuk Owner (Pemilik Toko) atau
              Admin pada toko <strong>{user.storeName}</strong>.
            </p>
            <button
              type="button"
              onClick={() => onSelectNav('dashboard')}
              className="mt-2 min-h-[42px] px-4 py-2 rounded-xl bg-[#134E3A] text-white text-sm font-semibold cursor-pointer"
            >
              Kembali ke Dashboard
            </button>
          </div>
        </div>
      );
    }
    return <FinancePage />;
  }

  if (activeNav === 'panduan') {
    return <UserGuidePage onSelectNav={onSelectNav} />;
  }

  if (activeNav === 'pengguna') {
    return <UsersPage user={user} />;
  }

  if (activeNav === 'pengaturan') {
    return <SettingsPage user={user} />;
  }

  const currentItem =
    NAVIGATION_ITEMS.find((item) => item.id === activeNav) ?? NAVIGATION_ITEMS[0];

  if (activeNav === 'dashboard') {
    const products = loadProducts();
    const storeSettings = loadStoreSettings(user.storeId, user.storeName);
    const minThreshold = loadMinStockThreshold();
    const stockSummary = summarizeProducts(products, minThreshold);
    const showStockAlerts =
      storeSettings.notifications.notifyLowStock ||
      storeSettings.notifications.notifyOutOfStock;

    return (
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Kartu Sambutan Utama */}
        <section className="rounded-2xl bg-[#134E3A] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-[#E5C16C]">
              {APP_IDENTITY.name} · {APP_IDENTITY.type}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-snug [text-wrap:balance]">
              Selamat {user.displayName}
            </h2>
            <p className="text-sm sm:text-base text-white/80 leading-relaxed">
              {APP_IDENTITY.tagline}. Struktur dasar aplikasi KASIRKU sudah siap
              digunakan untuk tahap pengembangan modul kasir dan usaha Anda.
            </p>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onSelectNav('kasir')}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#C89B3C] hover:bg-[#B88D30] text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Buka Halaman Kasir</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Identitas & Kesiapan Sistem Tahap 1 */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-white border border-neutral-200 p-5">
            <p className="text-xs text-neutral-500">Nama Aplikasi</p>
            <p className="font-display text-lg font-bold text-[#134E3A] mt-1">
              {APP_IDENTITY.name}
            </p>
            <p className="text-xs text-neutral-600 mt-1">{APP_IDENTITY.type}</p>
          </div>

          <div className="rounded-2xl bg-white border border-neutral-200 p-5">
            <p className="text-xs text-neutral-500">Mata Uang Aktif</p>
            <p className="font-display text-lg font-bold text-neutral-900 mt-1 tabular-nums">
              {APP_IDENTITY.currencyLabel}
            </p>
            <p className="text-xs text-neutral-600 mt-1 tabular-nums">
              Format nominal: {formatRupiah(0)}
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-neutral-200 p-5">
            <p className="text-xs text-neutral-500">Akun Aktif</p>
            <p className="font-display text-lg font-bold text-neutral-900 mt-1 truncate">
              {user.displayName}
            </p>
            <p className="text-xs text-neutral-600 mt-1">
              Peran: {user.role === 'Pemilik Toko' ? 'Owner (Pemilik Toko)' : user.role} · {user.storeName}
            </p>
          </div>
        </section>

        {/* Integrasi Notifikasi & Status Stok Barang */}
        <section
          aria-label="Pemantauan Stok Barang"
          className="rounded-2xl bg-white border border-neutral-200 p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-neutral-900">
                Pemantauan Stok Barang
              </h3>
              <p className="text-xs sm:text-sm text-neutral-600 mt-0.5 tabular-nums">
                Batas minimum stok saat ini:{' '}
                <strong className="font-semibold text-neutral-900">
                  {minThreshold} unit
                </strong>{' '}
                · Total {stockSummary.totalProducts} produk terdaftar
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                navigateToStockWithFilter(
                  showStockAlerts && stockSummary.warningCount > 0
                    ? 'bermasalah'
                    : 'semua'
                )
              }
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>
                {showStockAlerts && stockSummary.warningCount > 0
                  ? 'Lihat Produk Perlu Diisi Ulang'
                  : 'Kelola Stok Barang'}
              </span>
              <ArrowRight className="w-4 h-4 text-[#E5C16C]" />
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* Total Stok */}
            <div className="rounded-xl bg-[#F5F7F6] border border-neutral-200 p-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-neutral-700">
                  Total Stok
                </p>
                <p className="font-display text-2xl font-bold text-neutral-900 mt-1 tabular-nums">
                  {stockSummary.totalStock}
                </p>
                <p className="text-xs text-neutral-600 mt-1 tabular-nums">
                  Unit dari {stockSummary.totalProducts} produk
                </p>
              </div>
              <PackageCheck className="w-5 h-5 text-[#134E3A] shrink-0" />
            </div>

            {/* Stok Menipis (Kuning/Oranye) */}
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-amber-900">
                  Stok Menipis
                </p>
                <p className="font-display text-2xl font-bold text-amber-800 mt-1 tabular-nums">
                  {stockSummary.lowStockCount}
                </p>
                <p className="text-xs text-amber-800 mt-1 tabular-nums">
                  Produk dengan stok 1–{minThreshold} unit
                </p>
              </div>
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            </div>

            {/* Stok Habis (Merah) */}
            <div className="rounded-xl bg-red-50 border border-red-200 p-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-red-900">
                  Stok Habis
                </p>
                <p className="font-display text-2xl font-bold text-red-700 mt-1 tabular-nums">
                  {stockSummary.outOfStockCount}
                </p>
                <p className="text-xs text-red-800 mt-1">
                  Tidak dapat diproses dalam transaksi
                </p>
              </div>
              <AlertOctagon className="w-5 h-5 text-red-600 shrink-0" />
            </div>

            {/* Stok Aman (Hijau) */}
            <div className="rounded-xl bg-[#ECFDF5]/70 border border-[#134E3A]/20 p-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#134E3A]">
                  Stok Aman
                </p>
                <p className="font-display text-2xl font-bold text-[#134E3A] mt-1 tabular-nums">
                  {stockSummary.safeStockCount}
                </p>
                <p className="text-xs text-neutral-700 mt-1 tabular-nums">
                  Produk di atas {minThreshold} unit
                </p>
              </div>
              <CheckCircle2 className="w-5 h-5 text-[#134E3A] shrink-0" />
            </div>
          </div>
        </section>

        {/* Pintasan Menu Utama */}
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="font-display text-lg font-bold text-neutral-900">
              Struktur Menu Aplikasi
            </h3>
            <span className="text-xs text-neutral-500 tabular-nums">
              {NAVIGATION_ITEMS.length} halaman tersedia
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {DASHBOARD_SHORTCUTS.map((id) => {
              const item = NAVIGATION_ITEMS.find((nav) => nav.id === id)!;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectNav(item.id)}
                  className="text-left rounded-2xl bg-white border border-neutral-200 hover:border-[#134E3A]/40 hover:bg-[#F5F7F6]/60 p-5 transition-colors group cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#F5F7F6] group-hover:bg-white border border-neutral-200 flex items-center justify-center text-[#134E3A]">
                      <NavIcon id={item.id} className="w-5 h-5" />
                    </div>
                    <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:text-[#134E3A] transition-colors" />
                  </div>
                  <h4 className="font-display text-base font-bold text-neutral-900 mt-4">
                    {item.label}
                  </h4>
                  <p className="text-sm text-neutral-600 mt-1 leading-relaxed">
                    {item.description}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // Halaman Dasar untuk 9 Menu Lainnya (Tahap 1: struktur navigasi & halaman dasar)
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <section className="rounded-2xl bg-white border border-neutral-200 p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-start gap-5">
          <div className="w-12 h-12 rounded-2xl bg-[#134E3A] text-white flex items-center justify-center shrink-0">
            <NavIcon id={currentItem.id} className="w-6 h-6 text-[#E5C16C]" />
          </div>

          <div className="space-y-2 flex-1 min-w-0">
            <p className="text-xs font-medium text-[#134E3A]">
              Halaman Dasar · {APP_IDENTITY.name}
            </p>
            <h2 className="font-display text-2xl font-bold text-neutral-900">
              {currentItem.label}
            </h2>
            <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
              {currentItem.description}
            </p>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-neutral-200 space-y-4">
          <div className="rounded-xl bg-[#F5F7F6] border border-neutral-200/80 p-4 sm:p-5 flex items-start gap-3.5">
            <CheckCircle2 className="w-5 h-5 text-[#134E3A] shrink-0 mt-0.5" />
            <div className="space-y-1 text-sm">
              <p className="font-semibold text-neutral-900">
                Struktur Navigasi Tahap Pertama Siap
              </p>
              <p className="text-neutral-600 leading-relaxed">
                {currentItem.readySummary} Fitur operasional untuk halaman{' '}
                <strong className="font-medium text-neutral-800">
                  {currentItem.label}
                </strong>{' '}
                akan dibangun pada tahap pengembangan berikutnya sesuai instruksi Anda.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="text-xs text-neutral-500">
              Standar mata uang: <span className="font-medium text-neutral-700">{APP_IDENTITY.currencyLabel}</span>
            </div>

            <button
              type="button"
              onClick={() => onSelectNav('dashboard')}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-sm font-medium text-neutral-800 transition-colors cursor-pointer"
            >
              Kembali ke Dashboard
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
