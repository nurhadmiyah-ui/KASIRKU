import { UserRole } from './auth';

export type AccountStatus = 'aktif' | 'nonaktif';

export interface StoreUserAccount {
  id: string;
  storeId: string;
  storeName: string;
  fullName: string;
  email: string;
  phone: string;
  avatarDataUrl?: string;
  role: UserRole;
  status: AccountStatus;
  joinedAt: string;
  updatedAt: string;
  passwordHash: string;
  emailVerified?: boolean;
  verificationCodeHash?: string;
  verificationExpiresAt?: string;
  verificationSentAt?: string;
  verificationAttempts?: number;
  resetCodeHash?: string;
  resetExpiresAt?: string;
  resetSentAt?: string;
  resetAttempts?: number;
}

export interface UserFormInput {
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  status: AccountStatus;
  password?: string;
  confirmPassword?: string;
}

export interface UserSummaryMetrics {
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  roleCounts: Record<UserRole, number>;
}

export type RoleFilterOption = 'semua' | UserRole;
export type StatusFilterOption = 'semua' | AccountStatus;

export interface RolePermissionSpec {
  role: UserRole;
  shortDesc: string;
  permissions: string[];
  canAddUsers: boolean;
  canEditStaff: boolean;
  canManageOwner: boolean;
  canDeleteStaff: boolean;
  assignableRoles: UserRole[];
}

export const ALL_USER_ROLES: UserRole[] = [
  'Pemilik Toko',
  'Admin',
  'Kasir',
  'Karyawan',
];

export const ROLE_PERMISSION_SPECS: Record<UserRole, RolePermissionSpec> = {
  'Pemilik Toko': {
    role: 'Pemilik Toko',
    shortDesc: 'Kendali penuh atas toko, seluruh data usaha, dan akun tim.',
    permissions: [
      'Mengelola semua akun (Admin, Kasir, Karyawan) di tokonya',
      'Mengaktifkan, menonaktifkan, mengubah, atau menghapus akun staf',
      'Akses penuh Kasir, Produk, Stok, Transaksi, Laporan, dan Keuangan',
    ],
    canAddUsers: true,
    canEditStaff: true,
    canManageOwner: true,
    canDeleteStaff: true,
    assignableRoles: ['Admin', 'Kasir', 'Karyawan', 'Pemilik Toko'],
  },
  Admin: {
    role: 'Admin',
    shortDesc: 'Mengelola katalog, stok, laporan, dan akun staf operasional.',
    permissions: [
      'Menambah dan mengubah akun Kasir maupun Karyawan',
      'Mengelola Produk, Stok Barang, Laporan, dan Keuangan',
      'Tidak dapat mengubah atau menghapus akun Pemilik Toko',
    ],
    canAddUsers: true,
    canEditStaff: true,
    canManageOwner: false,
    canDeleteStaff: true,
    assignableRoles: ['Kasir', 'Karyawan'],
  },
  Kasir: {
    role: 'Kasir',
    shortDesc: 'Melayani transaksi penjualan pelanggan dan mencetak struk.',
    permissions: [
      'Memproses transaksi di halaman Kasir dan melihat Riwayat Transaksi',
      'Melihat ketersediaan produk beserta status stok',
      'Hanya dapat melihat daftar pengguna tanpa hak ubah atau hapus akun',
    ],
    canAddUsers: false,
    canEditStaff: false,
    canManageOwner: false,
    canDeleteStaff: false,
    assignableRoles: [],
  },
  Karyawan: {
    role: 'Karyawan',
    shortDesc: 'Membantu operasional gudang, pengecekan barang, dan stok.',
    permissions: [
      'Membantu pengecekan daftar barang dan pencatatan stok masuk/keluar',
      'Mengakses panduan penggunaan dan ringkasan toko',
      'Hanya dapat melihat daftar pengguna tanpa hak ubah atau hapus akun',
    ],
    canAddUsers: false,
    canEditStaff: false,
    canManageOwner: false,
    canDeleteStaff: false,
    assignableRoles: [],
  },
};
