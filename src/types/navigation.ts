export type NavItemId =
  | 'dashboard'
  | 'kasir'
  | 'produk'
  | 'kategori'
  | 'stok-barang'
  | 'transaksi'
  | 'laporan'
  | 'keuangan'
  | 'pengguna'
  | 'pengaturan'
  | 'panduan';

export type NavGroupId = 'utama' | 'inventaris' | 'operasional' | 'sistem';

export interface NavItem {
  id: NavItemId;
  label: string;
  shortLabel: string;
  group: NavGroupId;
  description: string;
  readySummary: string;
}
