import { SaleTransaction } from '../types/transaction';
import { getTransactionLocalDateKey } from './transactionService';

export type ReportPeriodType =
  | 'harian'
  | 'mingguan'
  | 'bulanan'
  | 'tahunan'
  | 'rentang';

export interface ReportFilterConfig {
  period: ReportPeriodType;
  date: string; // YYYY-MM-DD (dipakai untuk Harian & Mingguan)
  month: string; // YYYY-MM (dipakai untuk Bulanan)
  year: number; // YYYY (dipakai untuk Tahunan)
  startDate: string; // YYYY-MM-DD (dipakai untuk Rentang)
  endDate: string; // YYYY-MM-DD (dipakai untuk Rentang)
}

export interface ReportBucketPoint {
  key: string;
  label: string;
  fullLabel: string;
  transactionCount: number;
  totalSales: number;
  itemsSold: number;
}

export interface TopSellingProductRow {
  productId: string;
  code: string;
  name: string;
  quantitySold: number;
  grossSales: number;
  transactionCount: number;
}

export interface SalesReportResult {
  period: ReportPeriodType;
  periodTitle: string;
  periodRangeLabel: string;
  isDateRangeValid: boolean;
  transactionCount: number;
  totalSales: number;
  totalGrossSales: number;
  totalDiscount: number;
  totalItemsSold: number;
  averageTransaction: number;
  buckets: ReportBucketPoint[];
  topProducts: TopSellingProductRow[];
  transactions: SaleTransaction[];
}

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

export function getTodayLocalDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentLocalMonthKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function createDefaultReportFilter(
  now: Date = new Date()
): ReportFilterConfig {
  const today = getTodayLocalDateKey(now);
  const month = getCurrentLocalMonthKey(now);
  return {
    period: 'harian',
    date: today,
    month,
    year: now.getFullYear(),
    startDate: `${month}-01`,
    endDate: today,
  };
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
    const dayName = FULL_DAY_NAMES_ID[date.getDay()];
    return `${dayName}, ${d} ${month} ${y}`;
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
  const day = copy.getDay(); // 0 = Minggu, 1 = Senin .. 6 = Sabtu
  const diffToMonday = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diffToMonday);
  return copy;
}

export function getAvailableReportYears(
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
  return Array.from(years).sort((a, b) => b - a);
}

function sortTransactionsNewest(
  transactions: SaleTransaction[]
): SaleTransaction[] {
  return [...transactions].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

function aggregateTopProducts(
  transactions: SaleTransaction[]
): TopSellingProductRow[] {
  const map = new Map<
    string,
    TopSellingProductRow & { trxIds: Set<string> }
  >();

  for (const trx of transactions) {
    for (const item of trx.items) {
      const key = item.productId || item.code || item.name;
      const existing = map.get(key);
      if (existing) {
        existing.quantitySold += item.quantity;
        existing.grossSales += item.subtotal;
        existing.trxIds.add(trx.id);
      } else {
        map.set(key, {
          productId: item.productId,
          code: item.code,
          name: item.name,
          quantitySold: item.quantity,
          grossSales: item.subtotal,
          transactionCount: 1,
          trxIds: new Set([trx.id]),
        });
      }
    }
  }

  return Array.from(map.values())
    .map(({ trxIds, ...row }) => ({
      ...row,
      transactionCount: trxIds.size,
    }))
    .sort((a, b) => {
      if (b.quantitySold !== a.quantitySold) {
        return b.quantitySold - a.quantitySold;
      }
      return b.grossSales - a.grossSales;
    });
}

function getBucketSum(
  transactions: SaleTransaction[]
): {
  totalSales: number;
  totalGrossSales: number;
  totalDiscount: number;
  totalItemsSold: number;
} {
  let totalSales = 0;
  let totalGrossSales = 0;
  let totalDiscount = 0;
  let totalItemsSold = 0;

  for (const trx of transactions) {
    totalSales += trx.totalAmount;
    totalGrossSales += trx.subtotalAmount ?? trx.totalAmount;
    totalDiscount += trx.discountAmount ?? 0;
    for (const item of trx.items) {
      totalItemsSold += item.quantity;
    }
  }

  return {
    totalSales,
    totalGrossSales,
    totalDiscount,
    totalItemsSold,
  };
}

export function buildSalesReport(
  allTransactions: SaleTransaction[],
  filter: ReportFilterConfig
): SalesReportResult {
  let periodTitle = 'Laporan Harian';
  let periodRangeLabel = '';
  let isDateRangeValid = true;
  let filtered: SaleTransaction[] = [];
  const buckets: ReportBucketPoint[] = [];

  if (filter.period === 'harian') {
    periodTitle = 'Laporan Harian';
    const targetDate = parseLocalDateKey(filter.date);
    const targetKey = formatDateKey(targetDate);
    periodRangeLabel = formatReadableDateId(targetDate, true);

    filtered = allTransactions.filter(
      (trx) => getTransactionLocalDateKey(trx.createdAt) === targetKey
    );

    const hourlyTotals = Array.from({ length: 24 }, (_, hour) => ({
      key: String(hour).padStart(2, '0'),
      label: `${String(hour).padStart(2, '0')}:00`,
      fullLabel: `Pukul ${String(hour).padStart(2, '0')}:00 – ${String(hour).padStart(2, '0')}:59`,
      transactionCount: 0,
      totalSales: 0,
      itemsSold: 0,
    }));

    for (const trx of filtered) {
      const hour = new Date(trx.createdAt).getHours();
      const bucket = hourlyTotals[hour];
      if (bucket) {
        bucket.transactionCount += 1;
        bucket.totalSales += trx.totalAmount;
        bucket.itemsSold += trx.items.reduce((s, i) => s + i.quantity, 0);
      }
    }

    buckets.push(...hourlyTotals);
  } else if (filter.period === 'mingguan') {
    periodTitle = 'Laporan Mingguan';
    const refDate = parseLocalDateKey(filter.date);
    const monday = getMondayOfWeek(refDate);
    const sunday = addDays(monday, 6);
    periodRangeLabel = `${formatReadableDateId(monday)} – ${formatReadableDateId(sunday)}`;

    const dayBuckets = new Map<string, ReportBucketPoint>();
    for (let i = 0; i < 7; i += 1) {
      const dayDate = addDays(monday, i);
      const dayKey = formatDateKey(dayDate);
      const bucket: ReportBucketPoint = {
        key: dayKey,
        label: SHORT_DAY_NAMES_ID[dayDate.getDay()],
        fullLabel: formatReadableDateId(dayDate, true),
        transactionCount: 0,
        totalSales: 0,
        itemsSold: 0,
      };
      dayBuckets.set(dayKey, bucket);
      buckets.push(bucket);
    }

    const startKey = formatDateKey(monday);
    const endKey = formatDateKey(sunday);

    filtered = allTransactions.filter((trx) => {
      const key = getTransactionLocalDateKey(trx.createdAt);
      return key >= startKey && key <= endKey;
    });

    for (const trx of filtered) {
      const key = getTransactionLocalDateKey(trx.createdAt);
      const bucket = dayBuckets.get(key);
      if (bucket) {
        bucket.transactionCount += 1;
        bucket.totalSales += trx.totalAmount;
        bucket.itemsSold += trx.items.reduce((s, i) => s + i.quantity, 0);
      }
    }
  } else if (filter.period === 'bulanan') {
    periodTitle = 'Laporan Bulanan';
    const [rawYear, rawMonth] = filter.month.split('-').map(Number);
    const year = Number.isNaN(rawYear) ? new Date().getFullYear() : rawYear;
    const monthIndex =
      Number.isNaN(rawMonth) || rawMonth < 1 || rawMonth > 12
        ? new Date().getMonth()
        : rawMonth - 1;
    const monthPrefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    periodRangeLabel = `${FULL_MONTH_NAMES_ID[monthIndex]} ${year}`;

    const dayBuckets = new Map<string, ReportBucketPoint>();
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dayKey = `${monthPrefix}-${String(day).padStart(2, '0')}`;
      const dayDate = new Date(year, monthIndex, day);
      const bucket: ReportBucketPoint = {
        key: dayKey,
        label: String(day),
        fullLabel: formatReadableDateId(dayDate, true),
        transactionCount: 0,
        totalSales: 0,
        itemsSold: 0,
      };
      dayBuckets.set(dayKey, bucket);
      buckets.push(bucket);
    }

    filtered = allTransactions.filter((trx) =>
      getTransactionLocalDateKey(trx.createdAt).startsWith(monthPrefix)
    );

    for (const trx of filtered) {
      const key = getTransactionLocalDateKey(trx.createdAt);
      const bucket = dayBuckets.get(key);
      if (bucket) {
        bucket.transactionCount += 1;
        bucket.totalSales += trx.totalAmount;
        bucket.itemsSold += trx.items.reduce((s, i) => s + i.quantity, 0);
      }
    }
  } else if (filter.period === 'tahunan') {
    periodTitle = 'Laporan Tahunan';
    const year = filter.year || new Date().getFullYear();
    periodRangeLabel = `Tahun ${year}`;

    const monthBuckets = Array.from({ length: 12 }, (_, idx) => ({
      key: `${year}-${String(idx + 1).padStart(2, '0')}`,
      label: SHORT_MONTH_NAMES_ID[idx],
      fullLabel: `${FULL_MONTH_NAMES_ID[idx]} ${year}`,
      transactionCount: 0,
      totalSales: 0,
      itemsSold: 0,
    }));
    buckets.push(...monthBuckets);

    const yearPrefix = `${year}-`;
    filtered = allTransactions.filter((trx) =>
      getTransactionLocalDateKey(trx.createdAt).startsWith(yearPrefix)
    );

    for (const trx of filtered) {
      const d = new Date(trx.createdAt);
      if (d.getFullYear() === year) {
        const bucket = monthBuckets[d.getMonth()];
        if (bucket) {
          bucket.transactionCount += 1;
          bucket.totalSales += trx.totalAmount;
          bucket.itemsSold += trx.items.reduce((s, i) => s + i.quantity, 0);
        }
      }
    }
  } else {
    periodTitle = 'Laporan Rentang Tanggal';
    const startKey = filter.startDate || getTodayLocalDateKey();
    const endKey = filter.endDate || startKey;
    const startObj = parseLocalDateKey(startKey);
    const endObj = parseLocalDateKey(endKey);
    periodRangeLabel = `${formatReadableDateId(startObj)} – ${formatReadableDateId(endObj)}`;

    if (startKey > endKey) {
      isDateRangeValid = false;
      filtered = [];
    } else {
      filtered = allTransactions.filter((trx) => {
        const key = getTransactionLocalDateKey(trx.createdAt);
        return key >= startKey && key <= endKey;
      });

      const dayDiff =
        Math.round(
          (endObj.getTime() - startObj.getTime()) / (1000 * 60 * 60 * 24)
        ) + 1;

      if (dayDiff <= 35) {
        const dayBuckets = new Map<string, ReportBucketPoint>();
        for (let i = 0; i < dayDiff; i += 1) {
          const dayDate = addDays(startObj, i);
          const dayKey = formatDateKey(dayDate);
          const bucket: ReportBucketPoint = {
            key: dayKey,
            label: `${dayDate.getDate()}/${dayDate.getMonth() + 1}`,
            fullLabel: formatReadableDateId(dayDate, true),
            transactionCount: 0,
            totalSales: 0,
            itemsSold: 0,
          };
          dayBuckets.set(dayKey, bucket);
          buckets.push(bucket);
        }

        for (const trx of filtered) {
          const key = getTransactionLocalDateKey(trx.createdAt);
          const bucket = dayBuckets.get(key);
          if (bucket) {
            bucket.transactionCount += 1;
            bucket.totalSales += trx.totalAmount;
            bucket.itemsSold += trx.items.reduce((s, i) => s + i.quantity, 0);
          }
        }
      } else {
        // Kelompokkan per bulan apabila rentang lebih dari 35 hari
        const monthMap = new Map<string, ReportBucketPoint>();
        let cursor = new Date(startObj.getFullYear(), startObj.getMonth(), 1);
        const endMonth = new Date(endObj.getFullYear(), endObj.getMonth(), 1);
        while (cursor <= endMonth) {
          const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
          const bucket: ReportBucketPoint = {
            key,
            label: `${SHORT_MONTH_NAMES_ID[cursor.getMonth()]} ${String(cursor.getFullYear()).slice(-2)}`,
            fullLabel: `${FULL_MONTH_NAMES_ID[cursor.getMonth()]} ${cursor.getFullYear()}`,
            transactionCount: 0,
            totalSales: 0,
            itemsSold: 0,
          };
          monthMap.set(key, bucket);
          buckets.push(bucket);
          cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
        }

        for (const trx of filtered) {
          const d = new Date(trx.createdAt);
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          const bucket = monthMap.get(key);
          if (bucket) {
            bucket.transactionCount += 1;
            bucket.totalSales += trx.totalAmount;
            bucket.itemsSold += trx.items.reduce((s, i) => s + i.quantity, 0);
          }
        }
      }
    }
  }

  const sortedTransactions = sortTransactionsNewest(filtered);
  const { totalSales, totalGrossSales, totalDiscount, totalItemsSold } =
    getBucketSum(sortedTransactions);
  const transactionCount = sortedTransactions.length;
  const averageTransaction =
    transactionCount > 0 ? Math.round(totalSales / transactionCount) : 0;
  const topProducts = aggregateTopProducts(sortedTransactions);

  return {
    period: filter.period,
    periodTitle,
    periodRangeLabel,
    isDateRangeValid,
    transactionCount,
    totalSales,
    totalGrossSales,
    totalDiscount,
    totalItemsSold,
    averageTransaction,
    buckets,
    topProducts,
    transactions: sortedTransactions,
  };
}
