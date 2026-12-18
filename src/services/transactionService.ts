import { Product } from '../types/product';
import {
  PaymentMethod,
  SaleCartItem,
  SaleTransaction,
} from '../types/transaction';
import { recordKasirSaleIncome } from './financeService';
import { deductStockForSale, getStorage, loadProducts } from './productService';

export const TRANSACTIONS_STORAGE_KEY = 'kasirku_transactions_v1';

export function loadTransactions(
  storage: Storage | null = getStorage()
): SaleTransaction[] {
  if (!storage) return [];

  try {
    const raw = storage.getItem(TRANSACTIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return [...(parsed as SaleTransaction[])].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } catch {
    return [];
  }
}

export const TRANSACTIONS_UPDATED_EVENT = 'kasirku:transactions-updated';

export function saveTransactions(
  transactions: SaleTransaction[],
  storage: Storage | null = getStorage()
): void {
  if (!storage) return;
  try {
    storage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(transactions));
    if (typeof window !== 'undefined' && storage === window.localStorage) {
      window.dispatchEvent(new CustomEvent(TRANSACTIONS_UPDATED_EVENT));
    }
  } catch {
    // Abaikan jika penyimpanan dibatasi
  }
}

export function generateUniqueInvoiceNumber(
  existingTransactions: SaleTransaction[]
): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const prefix = `TRX-${y}${m}${d}`;

  const existingSet = new Set(
    existingTransactions.map((trx) => trx.invoiceNumber)
  );

  let seq = existingTransactions.length + 1;
  let candidate = `${prefix}-${String(seq).padStart(3, '0')}`;
  while (existingSet.has(candidate)) {
    seq += 1;
    candidate = `${prefix}-${String(seq).padStart(3, '0')}`;
  }

  return candidate;
}

export interface ProcessSaleInput {
  cartItems: SaleCartItem[];
  discountAmount?: number;
  paidAmount: number;
  paymentMethod: PaymentMethod;
  cashierName: string;
  clientRequestId?: string;
}

export interface ProcessSaleResult {
  ok: boolean;
  transaction?: SaleTransaction;
  updatedProducts?: Product[];
  duplicatePrevented?: boolean;
  error?: string;
}

export function processSaleTransaction(
  input: ProcessSaleInput,
  storage: Storage | null = getStorage()
): ProcessSaleResult {
  if (input.cartItems.length === 0) {
    return {
      ok: false,
      error: 'Tambahkan minimal 1 produk sebelum memproses pembayaran.',
    };
  }

  const existingTransactions = loadTransactions(storage);

  // Cegah duplikasi & pengurangan stok ganda apabila permintaan yang sama terkirim ulang
  if (input.clientRequestId) {
    const existingDuplicate = existingTransactions.find(
      (trx) => trx.clientRequestId === input.clientRequestId
    );
    if (existingDuplicate) {
      return {
        ok: true,
        transaction: existingDuplicate,
        duplicatePrevented: true,
      };
    }
  }

  const catalog = loadProducts(storage);
  const costLookup = new Map(catalog.map((p) => [p.id, p.buyPrice]));

  const normalizedItems = input.cartItems.map((item) => ({
    ...item,
    costPrice:
      typeof item.costPrice === 'number'
        ? item.costPrice
        : costLookup.get(item.productId),
    subtotal: item.price * item.quantity,
  }));

  const subtotalAmount = normalizedItems.reduce(
    (sum, item) => sum + item.subtotal,
    0
  );

  const rawDiscount = Math.max(0, Math.round(input.discountAmount ?? 0));
  if (rawDiscount > subtotalAmount) {
    return {
      ok: false,
      error: 'Nominal diskon tidak boleh melebihi subtotal belanja.',
    };
  }

  const totalAmount = Math.max(0, subtotalAmount - rawDiscount);
  const effectivePaid =
    input.paymentMethod === 'Tunai'
      ? Math.max(0, Math.round(input.paidAmount))
      : totalAmount;

  if (effectivePaid < totalAmount) {
    return {
      ok: false,
      error: 'Uang pembayaran kurang dari total belanja. Transaksi tidak dapat diselesaikan.',
    };
  }

  const invoiceNumber = generateUniqueInvoiceNumber(existingTransactions);

  // Kurangi stok secara otomatis & catat riwayat stok keluar
  const stockResult = deductStockForSale(
    normalizedItems.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
    })),
    invoiceNumber,
    storage
  );

  if (!stockResult.ok) {
    return {
      ok: false,
      error: stockResult.error,
    };
  }

  const transaction: SaleTransaction = {
    id: `trx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    invoiceNumber,
    clientRequestId: input.clientRequestId,
    items: normalizedItems,
    subtotalAmount,
    discountAmount: rawDiscount,
    totalAmount,
    paidAmount: effectivePaid,
    changeAmount: Math.max(0, effectivePaid - totalAmount),
    paymentMethod: input.paymentMethod,
    cashierName: input.cashierName,
    createdAt: new Date().toISOString(),
  };

  saveTransactions([transaction, ...existingTransactions], storage);
  recordKasirSaleIncome(transaction, storage);

  return {
    ok: true,
    transaction,
    updatedProducts: stockResult.products,
  };
}

export function getTransactionLocalDateKey(isoString: string): string {
  try {
    const date = new Date(isoString);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  } catch {
    return '';
  }
}

export function filterTransactions(
  transactions: SaleTransaction[],
  searchQuery: string,
  dateFilter = ''
): SaleTransaction[] {
  const q = searchQuery.trim().toLowerCase();

  return transactions
    .filter((trx) => {
      const matchesDate =
        dateFilter.trim() === '' ||
        getTransactionLocalDateKey(trx.createdAt) === dateFilter.trim();

      if (!matchesDate) return false;

      if (!q) return true;

      return (
        trx.invoiceNumber.toLowerCase().includes(q) ||
        trx.cashierName.toLowerCase().includes(q) ||
        trx.items.some((item) => item.name.toLowerCase().includes(q))
      );
    })
    .sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
}
