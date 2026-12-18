export type FinanceEntryType = 'pemasukan' | 'pengeluaran';

export type FinanceEntrySource = 'manual' | 'kasir';

export interface FinanceEntry {
  id: string;
  type: FinanceEntryType;
  source: FinanceEntrySource;
  date: string; // YYYY-MM-DD (tanggal lokal)
  category: string;
  amount: number;
  description: string;
  referenceTransactionId?: string;
  referenceInvoiceNumber?: string;
  createdAt: string;
}

export interface FinanceEntryInput {
  type: FinanceEntryType;
  date: string;
  category: string;
  amount: number;
  description: string;
}

export interface FinanceMutationResult {
  ok: boolean;
  entries: FinanceEntry[];
  createdEntry?: FinanceEntry;
  error?: string;
}

export const MANUAL_INCOME_CATEGORIES: string[] = [
  'Modal Tambahan',
  'Pendapatan Lainnya',
  'Pelunasan Piutang',
  'Investasi Usaha',
];

export const KASIR_INCOME_CATEGORY = 'Penjualan Kasir';

export const INVENTORY_PURCHASE_CATEGORY = 'Pembelian Barang';

export const EXPENSE_CATEGORIES: string[] = [
  'Pembelian Barang',
  'Listrik & Air',
  'Transportasi',
  'Gaji Karyawan',
  'Sewa Tempat',
  'Perlengkapan Usaha',
  'Biaya Lainnya',
];
