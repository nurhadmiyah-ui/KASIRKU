import {
  EXPENSE_CATEGORIES,
  FinanceEntry,
  FinanceEntryInput,
  FinanceMutationResult,
  INVENTORY_PURCHASE_CATEGORY,
  KASIR_INCOME_CATEGORY,
  MANUAL_INCOME_CATEGORIES,
} from '../types/finance';
import { Product } from '../types/product';
import { SaleTransaction } from '../types/transaction';
import { getStorage, loadProducts } from './productService';
import type { ReportFilterConfig, ReportPeriodType } from './reportService';

export const FINANCE_STORAGE_KEY = 'kasirku_finance_entries_v1';
export const FINANCE_UPDATED_EVENT = 'kasirku:finance-updated';

const SHORT_DAY_NAMES_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const FULL_DAY_NAMES_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];
const SHORT_MONTH_NAMES_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];
const FULL_MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function getTodayLocalDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getCurrentLocalMonthKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function getLocalDateKeyFromIso(isoString: string): string {
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '';
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  } catch {
    return '';
  }
}

function parseLocalDateKey(dateKey: string): Date {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return new Date();
  }
  return new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0, 0);
}

function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatReadableDateId(date: Date, includeDayName = false): string {
  const d = date.getDate();
  const month = SHORT_MONTH_NAMES_ID[date.getMonth()];
  const y = date.getFullYear();
  if (includeDayName) {
    return `${FULL_DAY_NAMES_ID[date.getDay()]}, ${d} ${month} ${y}`;
  }
  return `${d} ${month} ${y}`;
}

function addDays(date: Date, delta: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + delta);
  return next;
}

function getMondayOfWeek(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = copy.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diffToMonday);
  return copy;
}

function sortEntriesNewest(entries: FinanceEntry[]): FinanceEntry[] {
  return [...entries].sort((a, b) => {
    if (b.date !== a.date) return b.date.localeCompare(a.date);
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export function loadFinanceEntriesRaw(
  storage: Storage | null = getStorage()
): FinanceEntry[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(FINANCE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sortEntriesNewest(parsed as FinanceEntry[]);
  } catch {
    return [];
  }
}

export function saveFinanceEntries(
  entries: FinanceEntry[],
  storage: Storage | null = getStorage()
): void {
  if (!storage) return;
  try {
    storage.setItem(
      FINANCE_STORAGE_KEY,
      JSON.stringify(sortEntriesNewest(entries))
    );
    if (typeof window !== 'undefined' && storage === window.localStorage) {
      window.dispatchEvent(new CustomEvent(FINANCE_UPDATED_EVENT));
    }
  } catch {
    // Abaikan jika penyimpanan penuh atau dibatasi
  }
}

function buildKasirFinanceEntry(transaction: SaleTransaction): FinanceEntry {
  const dateKey =
    getLocalDateKeyFromIso(transaction.createdAt) || getTodayLocalDateKey();
  return {
    id: `fin_kasir_${transaction.id}`,
    type: 'pemasukan',
    source: 'kasir',
    date: dateKey,
    category: KASIR_INCOME_CATEGORY,
    amount: transaction.totalAmount,
    description: `Penjualan nota ${transaction.invoiceNumber} (${transaction.paymentMethod})`,
    referenceTransactionId: transaction.id,
    referenceInvoiceNumber: transaction.invoiceNumber,
    createdAt: transaction.createdAt,
  };
}

/**
 * Mencatat pemasukan otomatis dari 1 transaksi kasir dengan proteksi anti-duplikasi.
 */
export function recordKasirSaleIncome(
  transaction: SaleTransaction,
  storage: Storage | null = getStorage()
): { added: boolean; entries: FinanceEntry[] } {
  const current = loadFinanceEntriesRaw(storage);
  const alreadyExists = current.some(
    (entry) =>
      entry.source === 'kasir' &&
      (entry.referenceTransactionId === transaction.id ||
        entry.referenceInvoiceNumber === transaction.invoiceNumber)
  );

  if (alreadyExists) {
    return { added: false, entries: current };
  }

  const next = sortEntriesNewest([buildKasirFinanceEntry(transaction), ...current]);
  saveFinanceEntries(next, storage);
  return { added: true, entries: next };
}

/**
 * Menyinkronkan seluruh transaksi penjualan yang belum tercatat ke buku keuangan,
 * tanpa pernah menduplikasi transaksi yang sudah masuk sebelumnya.
 */
export function syncKasirTransactionsToFinance(
  transactions: SaleTransaction[],
  storage: Storage | null = getStorage()
): FinanceEntry[] {
  const current = loadFinanceEntriesRaw(storage);
  if (transactions.length === 0) return current;

  const existingTrxIds = new Set(
    current
      .filter((e) => e.source === 'kasir' && e.referenceTransactionId)
      .map((e) => e.referenceTransactionId!)
  );
  const existingInvoices = new Set(
    current
      .filter((e) => e.source === 'kasir' && e.referenceInvoiceNumber)
      .map((e) => e.referenceInvoiceNumber!)
  );

  const missing: FinanceEntry[] = [];
  for (const trx of transactions) {
    if (existingTrxIds.has(trx.id) || existingInvoices.has(trx.invoiceNumber)) {
      continue;
    }
    missing.push(buildKasirFinanceEntry(trx));
    existingTrxIds.add(trx.id);
    existingInvoices.add(trx.invoiceNumber);
  }

  if (missing.length === 0) {
    return current;
  }

  const merged = sortEntriesNewest([...missing, ...current]);
  saveFinanceEntries(merged, storage);
  return merged;
}

export function addManualFinanceEntry(
  input: FinanceEntryInput,
  storage: Storage | null = getStorage()
): FinanceMutationResult {
  const current = loadFinanceEntriesRaw(storage);
  const cleanDate = input.date.trim();
  const cleanCategory = input.category.trim();
  const cleanDescription = input.description.trim();
  const cleanAmount = Math.round(Number(input.amount));

  if (!cleanDate || !/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
    return {
      ok: false,
      entries: current,
      error: 'Tanggal pencatatan wajib diisi dengan format valid.',
    };
  }

  if (!cleanCategory) {
    return {
      ok: false,
      entries: current,
      error: 'Kategori wajib dipilih terlebih dahulu.',
    };
  }

  if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
    return {
      ok: false,
      entries: current,
      error: 'Nominal uang harus lebih dari Rp 0.',
    };
  }

  if (!cleanDescription) {
    return {
      ok: false,
      entries: current,
      error: 'Keterangan catatan wajib diisi.',
    };
  }

  const newEntry: FinanceEntry = {
    id: `fin_man_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type: input.type,
    source: 'manual',
    date: cleanDate,
    category: cleanCategory,
    amount: cleanAmount,
    description: cleanDescription,
    createdAt: new Date().toISOString(),
  };

  const next = sortEntriesNewest([newEntry, ...current]);
  saveFinanceEntries(next, storage);

  return {
    ok: true,
    entries: next,
    createdEntry: newEntry,
  };
}

export function deleteManualFinanceEntry(
  entryId: string,
  storage: Storage | null = getStorage()
): FinanceMutationResult {
  const current = loadFinanceEntriesRaw(storage);
  const target = current.find((item) => item.id === entryId);
  if (!target) {
    return {
      ok: false,
      entries: current,
      error: 'Catatan keuangan tidak ditemukan.',
    };
  }
  if (target.source === 'kasir') {
    return {
      ok: false,
      entries: current,
      error: 'Catatan otomatis dari kasir bersifat permanen dan tidak bisa dihapus.',
    };
  }

  const next = current.filter((item) => item.id !== entryId);
  saveFinanceEntries(next, storage);
  return {
    ok: true,
    entries: next,
  };
}

export interface FinanceBucketPoint {
  key: string;
  label: string;
  fullLabel: string;
  income: number;
  expense: number;
  netCashFlow: number;
}

export interface FinanceProfitCalculation {
  salesRevenue: number;
  manualIncome: number;
  totalIncome: number;
  costOfGoodsSold: number;
  operationalExpenses: number;
  inventoryPurchaseExpenses: number;
  totalExpense: number;
  cashBalance: number; // totalIncome - totalExpense
  grossProfit: number; // salesRevenue - costOfGoodsSold
  businessProfit: number; // salesRevenue - costOfGoodsSold - operationalExpenses
}

export interface FinanceReportResult {
  period: ReportPeriodType;
  periodTitle: string;
  periodRangeLabel: string;
  isDateRangeValid: boolean;
  summary: FinanceProfitCalculation;
  buckets: FinanceBucketPoint[];
  entries: FinanceEntry[];
}

export function computeTransactionCostOfGoods(
  transactions: SaleTransaction[],
  products: Product[]
): number {
  const byId = new Map<string, Product>();
  const byCode = new Map<string, Product>();
  for (const p of products) {
    byId.set(p.id, p);
    byCode.set(p.code.toUpperCase(), p);
  }

  let totalCost = 0;
  for (const trx of transactions) {
    for (const item of trx.items) {
      let unitCost = item.costPrice;
      if (typeof unitCost !== 'number' || Number.isNaN(unitCost)) {
        const matched =
          byId.get(item.productId) ?? byCode.get(item.code.toUpperCase());
        unitCost = matched?.buyPrice ?? 0;
      }
      totalCost += Math.max(0, unitCost) * item.quantity;
    }
  }
  return totalCost;
}

export function computeOverallFinanceSummary(
  entries: FinanceEntry[],
  transactions: SaleTransaction[],
  products: Product[]
): FinanceProfitCalculation {
  let salesRevenue = 0;
  let manualIncome = 0;
  let totalIncome = 0;
  let operationalExpenses = 0;
  let inventoryPurchaseExpenses = 0;
  let totalExpense = 0;

  for (const entry of entries) {
    if (entry.type === 'pemasukan') {
      totalIncome += entry.amount;
      if (entry.source === 'kasir') {
        salesRevenue += entry.amount;
      } else {
        manualIncome += entry.amount;
      }
    } else {
      totalExpense += entry.amount;
      if (entry.category === INVENTORY_PURCHASE_CATEGORY) {
        inventoryPurchaseExpenses += entry.amount;
      } else {
        operationalExpenses += entry.amount;
      }
    }
  }

  // Pastikan hasil penjualan selalu akurat dari transaksi nyata bila belum tersinkron
  const directSalesRevenue = transactions.reduce(
    (sum, trx) => sum + trx.totalAmount,
    0
  );
  if (transactions.length > 0 && salesRevenue === 0) {
    salesRevenue = directSalesRevenue;
  }

  const costOfGoodsSold = computeTransactionCostOfGoods(transactions, products);
  const cashBalance = totalIncome - totalExpense;
  const grossProfit = salesRevenue - costOfGoodsSold;
  const businessProfit = salesRevenue - costOfGoodsSold - operationalExpenses;

  return {
    salesRevenue,
    manualIncome,
    totalIncome,
    costOfGoodsSold,
    operationalExpenses,
    inventoryPurchaseExpenses,
    totalExpense,
    cashBalance,
    grossProfit,
    businessProfit,
  };
}

export function buildFinanceReport(
  allEntries: FinanceEntry[],
  allTransactions: SaleTransaction[],
  products: Product[],
  filter: ReportFilterConfig
): FinanceReportResult {
  let periodTitle = 'Laporan Keuangan Harian';
  let periodRangeLabel = '';
  let isDateRangeValid = true;
  let filteredEntries: FinanceEntry[] = [];
  let filteredTransactions: SaleTransaction[] = [];
  const buckets: FinanceBucketPoint[] = [];

  if (filter.period === 'harian') {
    periodTitle = 'Laporan Keuangan Harian';
    const targetDate = parseLocalDateKey(filter.date);
    const targetKey = formatDateKey(targetDate);
    periodRangeLabel = formatReadableDateId(targetDate, true);

    filteredEntries = allEntries.filter((e) => e.date === targetKey);
    filteredTransactions = allTransactions.filter(
      (trx) => getLocalDateKeyFromIso(trx.createdAt) === targetKey
    );

    const hourly = Array.from({ length: 24 }, (_, hour) => ({
      key: String(hour).padStart(2, '0'),
      label: `${String(hour).padStart(2, '0')}:00`,
      fullLabel: `Pukul ${String(hour).padStart(2, '0')}:00 – ${String(hour).padStart(2, '0')}:59`,
      income: 0,
      expense: 0,
      netCashFlow: 0,
    }));

    for (const entry of filteredEntries) {
      const createdDate = new Date(entry.createdAt);
      const createdKey = getLocalDateKeyFromIso(entry.createdAt);
      const hourIdx =
        createdKey === entry.date && !Number.isNaN(createdDate.getTime())
          ? createdDate.getHours()
          : 12;
      const b = hourly[hourIdx];
      if (b) {
        if (entry.type === 'pemasukan') b.income += entry.amount;
        else b.expense += entry.amount;
        b.netCashFlow = b.income - b.expense;
      }
    }
    buckets.push(...hourly);
  } else if (filter.period === 'mingguan') {
    periodTitle = 'Laporan Keuangan Mingguan';
    const refDate = parseLocalDateKey(filter.date);
    const monday = getMondayOfWeek(refDate);
    const sunday = addDays(monday, 6);
    const startKey = formatDateKey(monday);
    const endKey = formatDateKey(sunday);
    periodRangeLabel = `${formatReadableDateId(monday)} – ${formatReadableDateId(sunday)}`;

    const dayMap = new Map<string, FinanceBucketPoint>();
    for (let i = 0; i < 7; i += 1) {
      const d = addDays(monday, i);
      const k = formatDateKey(d);
      const b: FinanceBucketPoint = {
        key: k,
        label: SHORT_DAY_NAMES_ID[d.getDay()],
        fullLabel: formatReadableDateId(d, true),
        income: 0,
        expense: 0,
        netCashFlow: 0,
      };
      dayMap.set(k, b);
      buckets.push(b);
    }

    filteredEntries = allEntries.filter(
      (e) => e.date >= startKey && e.date <= endKey
    );
    filteredTransactions = allTransactions.filter((trx) => {
      const k = getLocalDateKeyFromIso(trx.createdAt);
      return k >= startKey && k <= endKey;
    });

    for (const entry of filteredEntries) {
      const b = dayMap.get(entry.date);
      if (b) {
        if (entry.type === 'pemasukan') b.income += entry.amount;
        else b.expense += entry.amount;
        b.netCashFlow = b.income - b.expense;
      }
    }
  } else if (filter.period === 'bulanan') {
    periodTitle = 'Laporan Keuangan Bulanan';
    const [rawYear, rawMonth] = filter.month.split('-').map(Number);
    const year = Number.isNaN(rawYear) ? new Date().getFullYear() : rawYear;
    const monthIndex =
      Number.isNaN(rawMonth) || rawMonth < 1 || rawMonth > 12
        ? new Date().getMonth()
        : rawMonth - 1;
    const monthPrefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    periodRangeLabel = `${FULL_MONTH_NAMES_ID[monthIndex]} ${year}`;

    const dayMap = new Map<string, FinanceBucketPoint>();
    for (let day = 1; day <= daysInMonth; day += 1) {
      const key = `${monthPrefix}-${String(day).padStart(2, '0')}`;
      const dayDate = new Date(year, monthIndex, day);
      const b: FinanceBucketPoint = {
        key,
        label: String(day),
        fullLabel: formatReadableDateId(dayDate, true),
        income: 0,
        expense: 0,
        netCashFlow: 0,
      };
      dayMap.set(key, b);
      buckets.push(b);
    }

    filteredEntries = allEntries.filter((e) => e.date.startsWith(monthPrefix));
    filteredTransactions = allTransactions.filter((trx) =>
      getLocalDateKeyFromIso(trx.createdAt).startsWith(monthPrefix)
    );

    for (const entry of filteredEntries) {
      const b = dayMap.get(entry.date);
      if (b) {
        if (entry.type === 'pemasukan') b.income += entry.amount;
        else b.expense += entry.amount;
        b.netCashFlow = b.income - b.expense;
      }
    }
  } else if (filter.period === 'tahunan') {
    periodTitle = 'Laporan Keuangan Tahunan';
    const year = filter.year || new Date().getFullYear();
    periodRangeLabel = `Tahun ${year}`;

    const monthBuckets = Array.from({ length: 12 }, (_, idx) => ({
      key: `${year}-${String(idx + 1).padStart(2, '0')}`,
      label: SHORT_MONTH_NAMES_ID[idx],
      fullLabel: `${FULL_MONTH_NAMES_ID[idx]} ${year}`,
      income: 0,
      expense: 0,
      netCashFlow: 0,
    }));
    buckets.push(...monthBuckets);

    const yearPrefix = `${year}-`;
    filteredEntries = allEntries.filter((e) => e.date.startsWith(yearPrefix));
    filteredTransactions = allTransactions.filter((trx) =>
      getLocalDateKeyFromIso(trx.createdAt).startsWith(yearPrefix)
    );

    for (const entry of filteredEntries) {
      const monthNum = Number(entry.date.split('-')[1]);
      const b = monthBuckets[monthNum - 1];
      if (b) {
        if (entry.type === 'pemasukan') b.income += entry.amount;
        else b.expense += entry.amount;
        b.netCashFlow = b.income - b.expense;
      }
    }
  } else {
    periodTitle = 'Laporan Keuangan Rentang Tanggal';
    const startKey = filter.startDate || getTodayLocalDateKey();
    const endKey = filter.endDate || startKey;
    const startObj = parseLocalDateKey(startKey);
    const endObj = parseLocalDateKey(endKey);
    periodRangeLabel = `${formatReadableDateId(startObj)} – ${formatReadableDateId(endObj)}`;

    if (startKey > endKey) {
      isDateRangeValid = false;
      filteredEntries = [];
      filteredTransactions = [];
    } else {
      filteredEntries = allEntries.filter(
        (e) => e.date >= startKey && e.date <= endKey
      );
      filteredTransactions = allTransactions.filter((trx) => {
        const k = getLocalDateKeyFromIso(trx.createdAt);
        return k >= startKey && k <= endKey;
      });

      const dayDiff =
        Math.round(
          (endObj.getTime() - startObj.getTime()) / (1000 * 60 * 60 * 24)
        ) + 1;

      if (dayDiff <= 35) {
        const dayMap = new Map<string, FinanceBucketPoint>();
        for (let i = 0; i < dayDiff; i += 1) {
          const d = addDays(startObj, i);
          const k = formatDateKey(d);
          const b: FinanceBucketPoint = {
            key: k,
            label: `${d.getDate()}/${d.getMonth() + 1}`,
            fullLabel: formatReadableDateId(d, true),
            income: 0,
            expense: 0,
            netCashFlow: 0,
          };
          dayMap.set(k, b);
          buckets.push(b);
        }
        for (const entry of filteredEntries) {
          const b = dayMap.get(entry.date);
          if (b) {
            if (entry.type === 'pemasukan') b.income += entry.amount;
            else b.expense += entry.amount;
            b.netCashFlow = b.income - b.expense;
          }
        }
      } else {
        const monthMap = new Map<string, FinanceBucketPoint>();
        let cursor = new Date(startObj.getFullYear(), startObj.getMonth(), 1);
        const endMonth = new Date(endObj.getFullYear(), endObj.getMonth(), 1);
        while (cursor <= endMonth) {
          const k = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
          const b: FinanceBucketPoint = {
            key: k,
            label: `${SHORT_MONTH_NAMES_ID[cursor.getMonth()]} ${String(cursor.getFullYear()).slice(-2)}`,
            fullLabel: `${FULL_MONTH_NAMES_ID[cursor.getMonth()]} ${cursor.getFullYear()}`,
            income: 0,
            expense: 0,
            netCashFlow: 0,
          };
          monthMap.set(k, b);
          buckets.push(b);
          cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
        }
        for (const entry of filteredEntries) {
          const k = entry.date.slice(0, 7);
          const b = monthMap.get(k);
          if (b) {
            if (entry.type === 'pemasukan') b.income += entry.amount;
            else b.expense += entry.amount;
            b.netCashFlow = b.income - b.expense;
          }
        }
      }
    }
  }

  const sortedEntries = sortEntriesNewest(filteredEntries);
  const summary = computeOverallFinanceSummary(
    sortedEntries,
    filteredTransactions,
    products
  );

  return {
    period: filter.period,
    periodTitle,
    periodRangeLabel,
    isDateRangeValid,
    summary,
    buckets,
    entries: sortedEntries,
  };
}

export function getAvailableFinanceYears(
  entries: FinanceEntry[],
  transactions: SaleTransaction[],
  now: Date = new Date()
): number[] {
  const years = new Set<number>([now.getFullYear()]);
  for (const trx of transactions) {
    const d = new Date(trx.createdAt);
    if (!Number.isNaN(d.getTime())) {
      years.add(d.getFullYear());
    }
  }
  for (const entry of entries) {
    const yr = Number(entry.date.slice(0, 4));
    if (!Number.isNaN(yr) && yr > 1900) {
      years.add(yr);
    }
  }
  return Array.from(years).sort((a, b) => b - a);
}

export function getAllFinanceCategories(entries: FinanceEntry[]): string[] {
  const set = new Set<string>([
    KASIR_INCOME_CATEGORY,
    ...MANUAL_INCOME_CATEGORIES,
    ...EXPENSE_CATEGORIES,
  ]);
  for (const entry of entries) {
    if (entry.category.trim()) set.add(entry.category.trim());
  }
  return Array.from(set);
}

export function createDefaultFinanceFilter(
  now: Date = new Date()
): ReportFilterConfig {
  return {
    period: 'bulanan',
    date: getTodayLocalDateKey(now),
    month: getCurrentLocalMonthKey(now),
    year: now.getFullYear(),
    startDate: `${getCurrentLocalMonthKey(now)}-01`,
    endDate: getTodayLocalDateKey(now),
  };
}

export function loadSyncedFinanceSnapshot(
  transactions: SaleTransaction[],
  storage: Storage | null = getStorage()
): { entries: FinanceEntry[]; products: Product[] } {
  const entries = syncKasirTransactionsToFinance(transactions, storage);
  const products = loadProducts(storage);
  return { entries, products };
}
