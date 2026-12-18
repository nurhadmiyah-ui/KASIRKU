export type HelpCategory =
  | 'Akun & Login'
  | 'Produk & Stok'
  | 'Kasir & Transaksi'
  | 'Struk & Printer'
  | 'Keuangan & Data'
  | 'Aplikasi & Perangkat';

export const HELP_CATEGORIES: HelpCategory[] = [
  'Akun & Login',
  'Produk & Stok',
  'Kasir & Transaksi',
  'Struk & Printer',
  'Keuangan & Data',
  'Aplikasi & Perangkat',
];

export interface UsageGuideTip {
  issue: string;
  solution: string;
}

export interface UsageGuideItem {
  id: string;
  title: string;
  category: HelpCategory;
  summary: string;
  steps: string[];
  troubleshootingTips?: UsageGuideTip[];
  keywords: string[];
}

export interface TroubleshootingItem {
  id: string;
  title: string;
  category: HelpCategory;
  summary: string;
  causes: string[];
  steps: string[];
  dataWarning: string;
  keywords: string[];
}

export type SupportReportStatus =
  | 'menunggu'
  | 'diperiksa'
  | 'selesai';

export interface SupportReport {
  id: string;
  ticketNumber: string;
  storeId: string;
  storeName: string;
  reporterUserId: string;
  reporterName: string;
  reporterEmail: string;
  appSection: string;
  description: string;
  errorMessage: string;
  screenshotDataUrl?: string;
  status: SupportReportStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSupportReportInput {
  reporterName: string;
  reporterEmail: string;
  appSection: string;
  description: string;
  errorMessage?: string;
  screenshotDataUrl?: string;
}

export const SUPPORT_STATUS_LABELS: Record<SupportReportStatus, string> = {
  menunggu: 'Menunggu ditangani',
  diperiksa: 'Sedang diperiksa',
  selesai: 'Selesai ditangani',
};

export const APP_PROBLEM_SECTIONS: string[] = [
  'Login & Pendaftaran',
  'Dashboard',
  'Produk & Kategori',
  'Stok Barang',
  'Kasir / Pembayaran',
  'Riwayat Transaksi',
  'Cetak Struk / PDF / Printer',
  'Laporan Penjualan',
  'Keuangan',
  'Pengguna & Hak Akses',
  'Pengaturan Toko & Akun',
  'Lainnya',
];
