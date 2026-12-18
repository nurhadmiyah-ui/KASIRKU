import { NavGroupId, NavItem } from '../types/navigation';

export const APP_IDENTITY = {
  name: 'KASIRKU',
  version: 'v1.0.0',
  type: 'Aplikasi Kasir Digital',
  tagline: 'Kelola Usaha, Mudahkan Transaksi',
  language: 'Indonesia',
  currencyCode: 'IDR',
  currencySymbol: 'Rp',
  currencyLabel: 'Rupiah (IDR)',
} as const;

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: APP_IDENTITY.currencyCode,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export const NAV_GROUP_LABELS: Record<NavGroupId, string> = {
  utama: 'Menu Utama',
  inventaris: 'Katalog & Stok',
  operasional: 'Penjualan & Arus Kas',
  sistem: 'Administrasi',
};

export const NAVIGATION_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    shortLabel: 'Beranda',
    group: 'utama',
    description: 'Ringkasan aktivitas usaha dan akses cepat ke seluruh menu KASIRKU.',
    readySummary: 'Halaman utama siap menampilkan ringkasan usaha harian dalam mata uang Rupiah (IDR).',
  },
  {
    id: 'kasir',
    label: 'Kasir',
    shortLabel: 'Kasir',
    group: 'utama',
    description: 'Area pencatatan penjualan dan perhitungan total belanja pelanggan.',
    readySummary: 'Halaman dasar Kasir telah tersedia untuk mengelola modul keranjang beserta pembayaran.',
  },
  {
    id: 'produk',
    label: 'Produk',
    shortLabel: 'Produk',
    group: 'inventaris',
    description: 'Daftar barang atau layanan yang dijual beserta harga jual dalam Rupiah.',
    readySummary: 'Struktur halaman Produk siap untuk pengelolaan daftar barang dan harga.',
  },
  {
    id: 'kategori',
    label: 'Kategori',
    shortLabel: 'Kategori',
    group: 'inventaris',
    description: 'Pengelompokan produk agar kasir lebih mudah mencari barang saat melayani pembeli.',
    readySummary: 'Struktur halaman Kategori siap digunakan untuk pengelompokan produk usaha.',
  },
  {
    id: 'stok-barang',
    label: 'Stok Barang',
    shortLabel: 'Stok',
    group: 'inventaris',
    description: 'Pemantauan ketersediaan stok masuk, barang keluar, serta batas minimum persediaan.',
    readySummary: 'Struktur halaman Stok Barang siap untuk pencatatan pergerakan inventaris.',
  },
  {
    id: 'transaksi',
    label: 'Transaksi',
    shortLabel: 'Transaksi',
    group: 'operasional',
    description: 'Riwayat seluruh transaksi penjualan yang sudah tercatat oleh kasir.',
    readySummary: 'Struktur halaman Transaksi siap menampung riwayat nota dan detail pembayaran.',
  },
  {
    id: 'laporan',
    label: 'Laporan',
    shortLabel: 'Laporan',
    group: 'operasional',
    description: 'Rekap penjualan harian, mingguan, dan bulanan untuk evaluasi usaha.',
    readySummary: 'Struktur halaman Laporan siap menampilkan ringkasan performa penjualan.',
  },
  {
    id: 'keuangan',
    label: 'Keuangan',
    shortLabel: 'Keuangan',
    group: 'operasional',
    description: 'Pencatatan pemasukan, pengeluaran operasional, dan arus kas usaha dalam IDR.',
    readySummary: 'Struktur halaman Keuangan siap untuk pengelolaan kas masuk dan keluar.',
  },
  {
    id: 'pengguna',
    label: 'Pengguna',
    shortLabel: 'Pengguna',
    group: 'sistem',
    description: 'Pengaturan akun Pemilik Toko, Admin, Kasir, dan Karyawan beserta hak aksesnya.',
    readySummary: 'Halaman Pengguna siap digunakan untuk mengelola akun, jabatan, dan status akses toko.',
  },
  {
    id: 'pengaturan',
    label: 'Pengaturan',
    shortLabel: 'Pengaturan',
    group: 'sistem',
    description: 'Profil toko, akun pribadi, struk belanja, batas stok, tampilan, notifikasi, serta keamanan.',
    readySummary: 'Halaman Pengaturan lengkap siap mengelola profil toko, akun, struk, stok, tampilan, dan keamanan.',
  },
  {
    id: 'panduan',
    label: 'Panduan',
    shortLabel: 'Panduan',
    group: 'sistem',
    description: 'Petunjuk langkah demi langkah penggunaan seluruh fitur serta pusat bantuan KASIRKU.',
    readySummary: 'Halaman Panduan Penggunaan membantu pengguna baru maupun lama mengoperasikan aplikasi.',
  },
];
