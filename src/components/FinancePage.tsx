import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Lock,
  Minus,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { APP_IDENTITY, formatRupiah } from '../config/appConfig';
import { exportFinanceReportToExcel, exportFinanceReportToPdf } from '../services/financeExportService';
import {
  addManualFinanceEntry,
  buildFinanceReport,
  computeOverallFinanceSummary,
  createDefaultFinanceFilter,
  deleteManualFinanceEntry,
  FINANCE_STORAGE_KEY,
  FINANCE_UPDATED_EVENT,
  getAllFinanceCategories,
  getAvailableFinanceYears,
  loadSyncedFinanceSnapshot,
} from '../services/financeService';
import { getCurrentLocalMonthKey, getTodayLocalDateKey, ReportFilterConfig, ReportPeriodType } from '../services/reportService';
import {
  loadTransactions,
  TRANSACTIONS_STORAGE_KEY,
  TRANSACTIONS_UPDATED_EVENT,
} from '../services/transactionService';
import {
  EXPENSE_CATEGORIES,
  FinanceEntry,
  FinanceEntryType,
  MANUAL_INCOME_CATEGORIES,
} from '../types/finance';
import { Product } from '../types/product';
import { SaleTransaction } from '../types/transaction';
import { FinanceChart } from './FinanceChart';

const PERIOD_TABS: { id: ReportPeriodType; label: string }[] = [
  { id: 'harian', label: 'Harian' },
  { id: 'mingguan', label: 'Mingguan' },
  { id: 'bulanan', label: 'Bulanan' },
  { id: 'tahunan', label: 'Tahunan' },
  { id: 'rentang', label: 'Rentang Tanggal' },
];

function formatDateId(dateStr: string): string {
  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    if (!y || !m || !d) return dateStr;
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(y, m - 1, d));
  } catch {
    return dateStr;
  }
}

export function FinancePage() {
  const [transactions, setTransactions] = useState<SaleTransaction[]>(() =>
    loadTransactions()
  );
  const [snapshot, setSnapshot] = useState<{
    entries: FinanceEntry[];
    products: Product[];
  }>(() => loadSyncedFinanceSnapshot(loadTransactions()));

  const [filter, setFilter] = useState<ReportFilterConfig>(() =>
    createDefaultFinanceFilter()
  );

  // Filter Riwayat Keuangan
  const [historyTypeFilter, setHistoryTypeFilter] = useState<
    'semua' | FinanceEntryType
  >('semua');
  const [historyCategoryFilter, setHistoryCategoryFilter] =
    useState<string>('Semua');
  const [historyDateFilter, setHistoryDateFilter] = useState<string>('');
  const [historySearch, setHistorySearch] = useState<string>('');

  // Modal Form Pencatatan Pemasukan / Pengeluaran
  const [formModalType, setFormModalType] = useState<FinanceEntryType | null>(
    null
  );
  const [formDate, setFormDate] = useState<string>(() => getTodayLocalDateKey());
  const [formCategory, setFormCategory] = useState<string>('');
  const [formAmountText, setFormAmountText] = useState<string>('');
  const [formDescription, setFormDescription] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  // Konfirmasi Hapus Catatan Manual
  const [entryToDelete, setEntryToDelete] = useState<FinanceEntry | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const refreshAll = useCallback(() => {
    const latestTrx = loadTransactions();
    setTransactions(latestTrx);
    setSnapshot(loadSyncedFinanceSnapshot(latestTrx));
  }, []);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (
        event.key === TRANSACTIONS_STORAGE_KEY ||
        event.key === FINANCE_STORAGE_KEY
      ) {
        refreshAll();
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshAll();
      }
    };

    window.addEventListener(TRANSACTIONS_UPDATED_EVENT, refreshAll);
    window.addEventListener(FINANCE_UPDATED_EVENT, refreshAll);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', refreshAll);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener(TRANSACTIONS_UPDATED_EVENT, refreshAll);
      window.removeEventListener(FINANCE_UPDATED_EVENT, refreshAll);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', refreshAll);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [refreshAll]);

  // Ringkasan Keseluruhan (Saldo Kas & Keuntungan Usaha menyeluruh)
  const overallSummary = useMemo(
    () =>
      computeOverallFinanceSummary(
        snapshot.entries,
        transactions,
        snapshot.products
      ),
    [snapshot.entries, snapshot.products, transactions]
  );

  // Laporan Sesuai Periode & Tanggal
  const report = useMemo(
    () =>
      buildFinanceReport(
        snapshot.entries,
        transactions,
        snapshot.products,
        filter
      ),
    [snapshot.entries, snapshot.products, transactions, filter]
  );

  const availableYears = useMemo(
    () => getAvailableFinanceYears(snapshot.entries, transactions),
    [snapshot.entries, transactions]
  );

  const incomeEntriesCount = useMemo(
    () => snapshot.entries.filter((e) => e.type === 'pemasukan').length,
    [snapshot.entries]
  );

  const expenseEntriesCount = useMemo(
    () => snapshot.entries.filter((e) => e.type === 'pengeluaran').length,
    [snapshot.entries]
  );

  const availableCategories = useMemo(() => {
    const all = getAllFinanceCategories(snapshot.entries);
    if (historyTypeFilter === 'pemasukan') {
      const incomeSet = new Set<string>([
        'Penjualan Kasir',
        ...MANUAL_INCOME_CATEGORIES,
        ...snapshot.entries
          .filter((e) => e.type === 'pemasukan')
          .map((e) => e.category),
      ]);
      return all.filter((cat) => incomeSet.has(cat));
    }
    if (historyTypeFilter === 'pengeluaran') {
      const expenseSet = new Set<string>([
        ...EXPENSE_CATEGORIES,
        ...snapshot.entries
          .filter((e) => e.type === 'pengeluaran')
          .map((e) => e.category),
      ]);
      return all.filter((cat) => expenseSet.has(cat));
    }
    return all;
  }, [snapshot.entries, historyTypeFilter]);

  const handleHistoryTabChange = (nextType: 'semua' | FinanceEntryType) => {
    setHistoryTypeFilter(nextType);
    setHistoryCategoryFilter('Semua');
  };

  // Riwayat Keuangan Terfilter
  const filteredHistoryEntries = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return snapshot.entries.filter((entry) => {
      if (historyTypeFilter !== 'semua' && entry.type !== historyTypeFilter) {
        return false;
      }
      if (
        historyCategoryFilter !== 'Semua' &&
        entry.category !== historyCategoryFilter
      ) {
        return false;
      }
      if (historyDateFilter.trim() !== '' && entry.date !== historyDateFilter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.description.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q) ||
        (entry.referenceInvoiceNumber ?? '').toLowerCase().includes(q)
      );
    });
  }, [
    snapshot.entries,
    historyTypeFilter,
    historyCategoryFilter,
    historyDateFilter,
    historySearch,
  ]);

  const openEntryModal = (type: FinanceEntryType) => {
    setFormModalType(type);
    setFormDate(getTodayLocalDateKey());
    setFormCategory(
      type === 'pemasukan'
        ? MANUAL_INCOME_CATEGORIES[0]
        : EXPENSE_CATEGORIES[0]
    );
    setFormAmountText('');
    setFormDescription('');
    setFormError(null);
  };

  const closeEntryModal = () => {
    setFormModalType(null);
    setFormError(null);
  };

  const handleSaveEntry = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formModalType) return;

    const parsedAmount = Number(formAmountText);
    if (
      formAmountText.trim() === '' ||
      Number.isNaN(parsedAmount) ||
      parsedAmount <= 0
    ) {
      setFormError('Masukkan nominal uang lebih dari Rp 0.');
      return;
    }

    const res = addManualFinanceEntry({
      type: formModalType,
      date: formDate,
      category: formCategory,
      amount: parsedAmount,
      description: formDescription,
    });

    if (!res.ok) {
      setFormError(res.error ?? 'Gagal menyimpan catatan keuangan.');
      return;
    }

    setSnapshot((prev) => ({ ...prev, entries: res.entries }));
    const label = formModalType === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran';
    setFormModalType(null);
    setFeedback({
      type: 'success',
      message: `${label} sebesar ${formatRupiah(Math.round(parsedAmount))} berhasil dicatat.`,
    });
  };

  const handleConfirmDelete = () => {
    if (!entryToDelete) return;
    const res = deleteManualFinanceEntry(entryToDelete.id);
    if (!res.ok) {
      setFeedback({
        type: 'error',
        message: res.error ?? 'Catatan gagal dihapus.',
      });
      setEntryToDelete(null);
      return;
    }
    setSnapshot((prev) => ({ ...prev, entries: res.entries }));
    setEntryToDelete(null);
    setFeedback({
      type: 'success',
      message: 'Catatan manual berhasil dihapus dari buku kas.',
    });
  };

  const handleResetToday = () => {
    const now = new Date();
    const today = getTodayLocalDateKey(now);
    const month = getCurrentLocalMonthKey(now);
    setFilter((prev) => ({
      ...prev,
      date: today,
      month,
      year: now.getFullYear(),
      startDate: `${month}-01`,
      endDate: today,
    }));
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = () => {
    const filename = exportFinanceReportToPdf(report);
    setFeedback({
      type: 'success',
      message: `Berkas PDF "${filename}" berhasil diunduh.`,
    });
  };

  const handleDownloadExcel = () => {
    const filename = exportFinanceReportToExcel(report);
    setFeedback({
      type: 'success',
      message: `Berkas Excel "${filename}" berhasil diunduh.`,
    });
  };

  const hasPeriodActivity = report.buckets.some(
    (b) => b.income > 0 || b.expense > 0
  );

  const hasHistoryFilter =
    historyTypeFilter !== 'semua' ||
    historyCategoryFilter !== 'Semua' ||
    historyDateFilter !== '' ||
    historySearch.trim() !== '';

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header & Tombol Catat Pemasukan / Pengeluaran */}
      <section className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 no-print">
        <div>
          <h2 className="font-display text-2xl font-bold text-neutral-900">
            Keuangan Usaha
          </h2>
          <p className="text-sm text-neutral-600 mt-1">
            Kelola arus kas masuk, biaya operasional, saldo tunai, serta laba bersih toko.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => openEntryModal('pemasukan')}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#E5C16C]" />
            <span>Catat Pemasukan</span>
          </button>

          <button
            type="button"
            onClick={() => openEntryModal('pengeluaran')}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#C89B3C] bg-[#FBF6EA] hover:bg-[#F5EBD2] text-[#7D5B12] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Minus className="w-4 h-4 text-[#C89B3C]" />
            <span>Catat Pengeluaran</span>
          </button>
        </div>
      </section>

      {/* Notifikasi Aksi */}
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 text-sm no-print ${
            feedback.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-[#ECFDF5] border-[#134E3A]/20 text-[#134E3A]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#134E3A]" />
            )}
            <span className="font-medium">{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Tutup pemberitahuan"
            className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Ringkasan Keuangan Keseluruhan (Saldo Kas vs Keuntungan Dipisah Jelas) */}
      <section aria-label="Ringkasan Keuangan Usaha" className="space-y-3 no-print">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {/* Total Pemasukan */}
          <div className="rounded-2xl bg-white border border-neutral-200 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-neutral-500">
                Total Pemasukan
              </span>
              <ArrowDownLeft className="w-4 h-4 text-[#134E3A]" />
            </div>
            <p className="font-display text-xl sm:text-2xl font-bold text-[#134E3A] mt-1.5 font-mono tabular-nums break-words">
              {formatRupiah(overallSummary.totalIncome)}
            </p>
            <p className="text-xs text-neutral-500 mt-1 tabular-nums">
              Kasir {formatRupiah(overallSummary.salesRevenue)} · Manual{' '}
              {formatRupiah(overallSummary.manualIncome)}
            </p>
          </div>

          {/* Total Pengeluaran */}
          <div className="rounded-2xl bg-white border border-neutral-200 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-neutral-500">
                Total Pengeluaran
              </span>
              <ArrowUpRight className="w-4 h-4 text-[#C89B3C]" />
            </div>
            <p className="font-display text-xl sm:text-2xl font-bold text-neutral-900 mt-1.5 font-mono tabular-nums break-words">
              {formatRupiah(overallSummary.totalExpense)}
            </p>
            <p className="text-xs text-neutral-500 mt-1 tabular-nums">
              Belanja stok {formatRupiah(overallSummary.inventoryPurchaseExpenses)} ·
              Operasional {formatRupiah(overallSummary.operationalExpenses)}
            </p>
          </div>

          {/* Sisa Saldo Kas (Terpisah dari Keuntungan) */}
          <div className="rounded-2xl bg-[#ECFDF5]/60 border border-[#134E3A]/20 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#134E3A]">
                Sisa Saldo Kas
              </span>
              <Wallet className="w-4 h-4 text-[#134E3A]" />
            </div>
            <p
              className={`font-display text-xl sm:text-2xl font-bold mt-1.5 font-mono tabular-nums break-words ${
                overallSummary.cashBalance < 0
                  ? 'text-red-700'
                  : 'text-[#134E3A]'
              }`}
            >
              {formatRupiah(overallSummary.cashBalance)}
            </p>
            <p className="text-xs text-neutral-700 mt-1">
              Rumus: Pemasukan dikurangi pengeluaran
            </p>
          </div>

          {/* Keuntungan Usaha (Terpisah dari Saldo Kas) */}
          <div className="rounded-2xl bg-[#FBF6EA]/80 border border-[#C89B3C]/40 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#7D5B12]">
                Keuntungan Usaha
              </span>
              <span className="text-[11px] font-semibold text-[#7D5B12]">
                Laba Bersih
              </span>
            </div>
            <p
              className={`font-display text-xl sm:text-2xl font-bold mt-1.5 font-mono tabular-nums break-words ${
                overallSummary.businessProfit < 0
                  ? 'text-red-700'
                  : 'text-[#7D5B12]'
              }`}
            >
              {formatRupiah(overallSummary.businessProfit)}
            </p>
            <p className="text-xs text-neutral-700 mt-1 tabular-nums">
              Penjualan - modal terjual ({formatRupiah(overallSummary.costOfGoodsSold)}) -
              operasional
            </p>
          </div>
        </div>
      </section>

      {/* Filter Periode Laporan Keuangan & Tombol Cetak / Unduh */}
      <section className="rounded-2xl bg-white border border-neutral-200 p-4 sm:p-5 space-y-4 no-print">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-neutral-900">
              Laporan &amp; Grafik Keuangan
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              Pilih rentang waktu untuk melihat perkembangan arus kas dan laba.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-neutral-800 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#134E3A]" />
              <span>Cetak</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[#134E3A] bg-white hover:bg-[#F5F7F6] text-[#134E3A] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[#C89B3C]" />
              <span>Unduh PDF</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadExcel}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#E5C16C]" />
              <span>Unduh Excel</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pt-2 border-t border-neutral-100">
          <div
            role="tablist"
            aria-label="Periode laporan keuangan"
            className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F5F7F6] rounded-xl w-fit"
          >
            {PERIOD_TABS.map((tab) => {
              const isActive = filter.period === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() =>
                    setFilter((prev) => ({ ...prev, period: tab.id }))
                  }
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#134E3A] text-white'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {(filter.period === 'harian' || filter.period === 'mingguan') && (
              <div className="flex items-center gap-2">
                <label
                  htmlFor="finance-date-picker"
                  className="text-xs font-medium text-neutral-600 whitespace-nowrap"
                >
                  {filter.period === 'harian' ? 'Tanggal:' : 'Acuan Minggu:'}
                </label>
                <div className="relative">
                  <Calendar
                    className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="finance-date-picker"
                    type="date"
                    value={filter.date}
                    onChange={(e) =>
                      setFilter((prev) => ({
                        ...prev,
                        date: e.target.value || getTodayLocalDateKey(),
                      }))
                    }
                    className="min-h-[42px] pl-9 pr-3 py-1.5 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                  />
                </div>
              </div>
            )}

            {filter.period === 'bulanan' && (
              <div className="flex items-center gap-2">
                <label
                  htmlFor="finance-month-picker"
                  className="text-xs font-medium text-neutral-600 whitespace-nowrap"
                >
                  Bulan:
                </label>
                <input
                  id="finance-month-picker"
                  type="month"
                  value={filter.month}
                  onChange={(e) =>
                    setFilter((prev) => ({
                      ...prev,
                      month: e.target.value || getCurrentLocalMonthKey(),
                    }))
                  }
                  className="min-h-[42px] px-3.5 py-1.5 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                />
              </div>
            )}

            {filter.period === 'tahunan' && (
              <div className="flex items-center gap-2">
                <label
                  htmlFor="finance-year-picker"
                  className="text-xs font-medium text-neutral-600 whitespace-nowrap"
                >
                  Tahun:
                </label>
                <select
                  id="finance-year-picker"
                  value={filter.year}
                  onChange={(e) =>
                    setFilter((prev) => ({
                      ...prev,
                      year: Number(e.target.value) || new Date().getFullYear(),
                    }))
                  }
                  className="min-h-[42px] px-3.5 py-1.5 rounded-xl border border-neutral-300 bg-white text-sm font-mono tabular-nums text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15 cursor-pointer"
                >
                  {availableYears.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {filter.period === 'rentang' && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <label
                    htmlFor="finance-start-date"
                    className="text-xs font-medium text-neutral-600"
                  >
                    Dari:
                  </label>
                  <input
                    id="finance-start-date"
                    type="date"
                    value={filter.startDate}
                    onChange={(e) =>
                      setFilter((prev) => ({
                        ...prev,
                        startDate: e.target.value || getTodayLocalDateKey(),
                      }))
                    }
                    className="min-h-[42px] px-3 py-1.5 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <label
                    htmlFor="finance-end-date"
                    className="text-xs font-medium text-neutral-600"
                  >
                    Sampai:
                  </label>
                  <input
                    id="finance-end-date"
                    type="date"
                    value={filter.endDate}
                    onChange={(e) =>
                      setFilter((prev) => ({
                        ...prev,
                        endDate: e.target.value || getTodayLocalDateKey(),
                      }))
                    }
                    className="min-h-[42px] px-3 py-1.5 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleResetToday}
              className="min-h-[42px] px-3.5 py-1.5 rounded-xl border border-neutral-200 bg-[#F5F7F6] hover:bg-neutral-200/70 text-xs font-medium text-neutral-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Hari Ini</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600">
          <span>
            {report.periodTitle} ·{' '}
            <strong className="font-semibold text-neutral-900">
              {report.periodRangeLabel}
            </strong>
          </span>
          {!report.isDateRangeValid && (
            <span className="font-medium text-red-600">
              Tanggal awal tidak boleh melebihi batas akhir.
            </span>
          )}
        </div>
      </section>

      {/* Area Laporan Dapat Dicetak */}
      <div id="kasirku-finance-print" className="space-y-5">
        {/* Header Cetak */}
        <div className="hidden print:block border-b-2 border-[#134E3A] pb-3 mb-4">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h1 className="font-display text-xl font-bold text-[#134E3A]">
                {APP_IDENTITY.name} — {report.periodTitle}
              </h1>
              <p className="text-xs text-neutral-600 mt-0.5">
                {APP_IDENTITY.tagline}
              </p>
            </div>
            <div className="text-right text-xs text-neutral-600">
              <p className="font-semibold text-neutral-900">
                Periode: {report.periodRangeLabel}
              </p>
              <p>Dicetak: {formatDateId(getTodayLocalDateKey())}</p>
            </div>
          </div>
        </div>

        {/* Ringkasan Periode Terpilih */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-2xl bg-white border border-neutral-200 p-4">
            <p className="text-xs text-neutral-500">Pemasukan Periode</p>
            <p className="font-display text-lg sm:text-xl font-bold text-[#134E3A] mt-1 font-mono tabular-nums">
              {formatRupiah(report.summary.totalIncome)}
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-neutral-200 p-4">
            <p className="text-xs text-neutral-500">Pengeluaran Periode</p>
            <p className="font-display text-lg sm:text-xl font-bold text-neutral-900 mt-1 font-mono tabular-nums">
              {formatRupiah(report.summary.totalExpense)}
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-neutral-200 p-4">
            <p className="text-xs text-neutral-500">Selisih Kas Periode</p>
            <p
              className={`font-display text-lg sm:text-xl font-bold mt-1 font-mono tabular-nums ${
                report.summary.cashBalance < 0
                  ? 'text-red-700'
                  : 'text-[#134E3A]'
              }`}
            >
              {formatRupiah(report.summary.cashBalance)}
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-neutral-200 p-4">
            <p className="text-xs text-neutral-500">Keuntungan Periode</p>
            <p
              className={`font-display text-lg sm:text-xl font-bold mt-1 font-mono tabular-nums ${
                report.summary.businessProfit < 0
                  ? 'text-red-700'
                  : 'text-[#7D5B12]'
              }`}
            >
              {formatRupiah(report.summary.businessProfit)}
            </p>
          </div>
        </section>

        {/* Grafik Pemasukan & Pengeluaran */}
        <FinanceChart
          buckets={report.buckets}
          periodRangeLabel={report.periodRangeLabel}
          hasActivity={hasPeriodActivity}
        />

        {/* Riwayat Keuangan (Semua Pemasukan & Pengeluaran dengan Filter Tanggal & Kategori) */}
        <section className="rounded-2xl bg-white border border-neutral-200 overflow-hidden">
          <div className="p-5 border-b border-neutral-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-neutral-900">
                  Riwayat Keuangan
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">
                  Menampilkan {filteredHistoryEntries.length} dari{' '}
                  {snapshot.entries.length} catatan pemasukan maupun pengeluaran
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Saring jenis catatan"
                className="flex flex-wrap items-center gap-1 p-1 bg-[#F5F7F6] rounded-xl w-fit no-print"
              >
                {(
                  [
                    {
                      id: 'semua',
                      label: `Semua (${snapshot.entries.length})`,
                    },
                    {
                      id: 'pemasukan',
                      label: `Pemasukan (${incomeEntriesCount})`,
                    },
                    {
                      id: 'pengeluaran',
                      label: `Pengeluaran (${expenseEntriesCount})`,
                    },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={historyTypeFilter === t.id}
                    onClick={() => handleHistoryTabChange(t.id)}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                      historyTypeFilter === t.id
                        ? 'bg-white text-[#134E3A] shadow-xs'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Filter Pencarian, Kategori & Tanggal */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 no-print">
              <div className="relative md:col-span-5">
                <Search
                  className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Cari keterangan, kategori, atau nota..."
                  aria-label="Cari catatan keuangan"
                  className="w-full min-h-[42px] pl-10 pr-9 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                />
                {historySearch && (
                  <button
                    type="button"
                    onClick={() => setHistorySearch('')}
                    aria-label="Hapus pencarian"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[30px] min-h-[30px] flex items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="md:col-span-4">
                <label htmlFor="history-category-filter" className="sr-only">
                  Filter kategori
                </label>
                <select
                  id="history-category-filter"
                  value={historyCategoryFilter}
                  onChange={(e) => setHistoryCategoryFilter(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15 cursor-pointer"
                >
                  <option value="Semua">Semua Kategori</option>
                  {availableCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 md:col-span-3">
                <input
                  type="date"
                  value={historyDateFilter}
                  onChange={(e) => setHistoryDateFilter(e.target.value)}
                  aria-label="Saring riwayat berdasarkan tanggal"
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                />
                {hasHistoryFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      setHistoryTypeFilter('semua');
                      setHistoryCategoryFilter('Semua');
                      setHistoryDateFilter('');
                      setHistorySearch('');
                    }}
                    className="min-h-[42px] px-3 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-xs font-medium text-neutral-700 whitespace-nowrap cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>

          {filteredHistoryEntries.length === 0 ? (
            <div className="p-8 sm:p-10 text-center space-y-3">
              <Wallet className="w-9 h-9 text-[#134E3A] mx-auto" />
              {historyTypeFilter === 'pengeluaran' && expenseEntriesCount === 0 ? (
                <>
                  <p className="text-sm font-semibold text-neutral-900">
                    Belum ada catatan pengeluaran
                  </p>
                  <p className="text-xs text-neutral-500 max-w-md mx-auto">
                    Pengeluaran usaha seperti pembelian stok barang, listrik, transportasi, gaji karyawan, atau sewa belum dicatat.
                  </p>
                  <div className="pt-1 no-print">
                    <button
                      type="button"
                      onClick={() => openEntryModal('pengeluaran')}
                      className="min-h-[42px] px-4 py-2 rounded-xl border border-[#C89B3C] bg-[#FBF6EA] hover:bg-[#F5EBD2] text-[#7D5B12] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Minus className="w-4 h-4 text-[#C89B3C]" />
                      <span>Catat Pengeluaran</span>
                    </button>
                  </div>
                </>
              ) : historyTypeFilter === 'pemasukan' && incomeEntriesCount === 0 ? (
                <>
                  <p className="text-sm font-semibold text-neutral-900">
                    Belum ada catatan pemasukan
                  </p>
                  <p className="text-xs text-neutral-500 max-w-md mx-auto">
                    Pemasukan masuk otomatis dari transaksi Kasir atau bisa dicatat manual di sini.
                  </p>
                  <div className="pt-1 no-print">
                    <button
                      type="button"
                      onClick={() => openEntryModal('pemasukan')}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4 text-[#E5C16C]" />
                      <span>Catat Pemasukan</span>
                    </button>
                  </div>
                </>
              ) : snapshot.entries.length === 0 ? (
                <>
                  <p className="text-sm font-semibold text-neutral-900">
                    Belum ada catatan keuangan tersimpan
                  </p>
                  <p className="text-xs text-neutral-500 max-w-md mx-auto">
                    Tambahkan pemasukan, pengeluaran, atau selesaikan penjualan di kasir.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold text-neutral-900">
                    Tidak ada catatan sesuai filter
                  </p>
                  <p className="text-xs text-neutral-500 max-w-md mx-auto">
                    Ubah kata pencarian, kategori, ataupun tanggal untuk melihat data lainnya.
                  </p>
                  <div className="pt-1 no-print">
                    <button
                      type="button"
                      onClick={() => {
                        setHistoryTypeFilter('semua');
                        setHistoryCategoryFilter('Semua');
                        setHistoryDateFilter('');
                        setHistorySearch('');
                      }}
                      className="min-h-[40px] px-4 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-xs font-semibold text-neutral-700 cursor-pointer"
                    >
                      Tampilkan Semua Catatan
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <>
              {/* Tabel Desktop */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F5F7F6] border-b border-neutral-200 text-xs font-semibold text-neutral-600">
                      <th className="py-3.5 px-4 whitespace-nowrap">Tanggal</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Jenis</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Kategori</th>
                      <th className="py-3.5 px-4">Keterangan</th>
                      <th className="py-3.5 px-4 text-right whitespace-nowrap">
                        Nominal
                      </th>
                      <th className="py-3.5 px-4 text-right whitespace-nowrap no-print">
                        Sumber
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 text-sm">
                    {filteredHistoryEntries.map((entry) => {
                      const isIncome = entry.type === 'pemasukan';
                      return (
                        <tr
                          key={entry.id}
                          className="hover:bg-[#F5F7F6]/60 transition-colors"
                        >
                          <td className="py-3.5 px-4 text-xs text-neutral-600 whitespace-nowrap tabular-nums">
                            {formatDateId(entry.date)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {isIncome ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#134E3A]">
                                <ArrowDownLeft className="w-4 h-4 shrink-0" />
                                <span>Pemasukan</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C6414]">
                                <ArrowUpRight className="w-4 h-4 shrink-0" />
                                <span>Pengeluaran</span>
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-neutral-800 whitespace-nowrap">
                            {entry.category}
                          </td>
                          <td className="py-3.5 px-4 text-neutral-700">
                            {entry.description}
                          </td>
                          <td
                            className={`py-3.5 px-4 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                              isIncome ? 'text-[#134E3A]' : 'text-red-700'
                            }`}
                          >
                            {isIncome ? '+' : '-'}
                            {formatRupiah(entry.amount)}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap no-print">
                            {entry.source === 'kasir' ? (
                              <span className="inline-flex items-center gap-1 text-xs text-neutral-500">
                                <Lock className="w-3.5 h-3.5 text-[#C89B3C]" />
                                <span>Kasir</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setEntryToDelete(entry)}
                                aria-label={`Hapus catatan ${entry.description}`}
                                className="min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Hapus</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Kartu Mobile */}
              <div className="md:hidden divide-y divide-neutral-200">
                {filteredHistoryEntries.map((entry) => {
                  const isIncome = entry.type === 'pemasukan';
                  return (
                    <article key={entry.id} className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        {isIncome ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#134E3A]">
                            <ArrowDownLeft className="w-3.5 h-3.5" />
                            <span>Pemasukan · {entry.category}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#8C6414]">
                            <ArrowUpRight className="w-3.5 h-3.5" />
                            <span>Pengeluaran · {entry.category}</span>
                          </span>
                        )}
                        <span className="text-xs text-neutral-500 tabular-nums">
                          {formatDateId(entry.date)}
                        </span>
                      </div>

                      <div className="flex items-baseline justify-between gap-3">
                        <p className="text-sm text-neutral-900 font-medium">
                          {entry.description}
                        </p>
                        <span
                          className={`font-mono tabular-nums text-sm font-bold shrink-0 ${
                            isIncome ? 'text-[#134E3A]' : 'text-red-700'
                          }`}
                        >
                          {isIncome ? '+' : '-'}
                          {formatRupiah(entry.amount)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-neutral-500 pt-1 no-print">
                        <span>
                          {entry.source === 'kasir'
                            ? 'Otomatis dari Kasir'
                            : 'Catatan Manual'}
                        </span>
                        {entry.source === 'manual' && (
                          <button
                            type="button"
                            onClick={() => setEntryToDelete(entry)}
                            className="text-red-600 font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </div>

      {/* Modal Tambah Pemasukan / Pengeluaran Manual */}
      {formModalType && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="finance-form-title"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={closeEntryModal}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl border border-neutral-200 shadow-xl p-6 space-y-5 max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="finance-form-title"
                  className="font-display text-lg font-bold text-neutral-900"
                >
                  {formModalType === 'pemasukan'
                    ? 'Catat Pemasukan Baru'
                    : 'Catat Pengeluaran Usaha'}
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  {formModalType === 'pemasukan'
                    ? 'Tambahkan dana masuk di luar penjualan kasir.'
                    : 'Masukkan biaya operasional atau belanja barang usaha.'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeEntryModal}
                aria-label="Tutup formulir"
                className="min-w-[36px] min-h-[36px] -mt-1 -mr-1 flex items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-[#F5F7F6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 flex items-start gap-2 text-xs text-red-800"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveEntry} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="finance-entry-date"
                  className="block text-sm font-medium text-neutral-800 mb-1.5"
                >
                  Tanggal
                </label>
                <input
                  id="finance-entry-date"
                  type="date"
                  value={formDate}
                  onChange={(e) => {
                    setFormDate(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                />
              </div>

              <div>
                <label
                  htmlFor="finance-entry-category"
                  className="block text-sm font-medium text-neutral-800 mb-1.5"
                >
                  Kategori
                </label>
                <select
                  id="finance-entry-category"
                  value={formCategory}
                  onChange={(e) => {
                    setFormCategory(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15 cursor-pointer"
                >
                  {(formModalType === 'pemasukan'
                    ? MANUAL_INCOME_CATEGORIES
                    : EXPENSE_CATEGORIES
                  ).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="finance-entry-amount"
                  className="block text-sm font-medium text-neutral-800 mb-1.5"
                >
                  Nominal Uang
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-neutral-500">
                    Rp
                  </span>
                  <input
                    id="finance-entry-amount"
                    type="number"
                    min={1}
                    step={1}
                    inputMode="numeric"
                    value={formAmountText}
                    onChange={(e) => {
                      setFormAmountText(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder="0"
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-sm font-mono tabular-nums text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="finance-entry-description"
                  className="block text-sm font-medium text-neutral-800 mb-1.5"
                >
                  Keterangan
                </label>
                <input
                  id="finance-entry-description"
                  type="text"
                  value={formDescription}
                  onChange={(e) => {
                    setFormDescription(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder={
                    formModalType === 'pemasukan'
                      ? 'Contoh: Tambahan modal kas laci'
                      : 'Contoh: Tagihan listrik toko bulan ini'
                  }
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={closeEntryModal}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-sm font-medium text-neutral-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-sm font-semibold cursor-pointer"
                >
                  Simpan Catatan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dialog Konfirmasi Hapus Catatan Manual */}
      {entryToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-finance-title"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setEntryToDelete(null)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-neutral-200 shadow-xl p-6 space-y-4">
            <h2
              id="delete-finance-title"
              className="font-display text-lg font-bold text-neutral-900"
            >
              Hapus Catatan Manual?
            </h2>
            <p className="text-sm text-neutral-600">
              Item berikut akan dihapus permanen dari buku kas:
            </p>
            <div className="rounded-xl bg-[#F5F7F6] border border-neutral-200 px-4 py-3 text-sm space-y-0.5">
              <p className="font-semibold text-neutral-900">
                {entryToDelete.description}
              </p>
              <p className="text-xs text-neutral-600 font-mono tabular-nums">
                {entryToDelete.category} · {formatRupiah(entryToDelete.amount)}
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => setEntryToDelete(null)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-sm font-medium text-neutral-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
