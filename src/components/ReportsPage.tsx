import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Printer,
  Receipt,
  RotateCcw,
  ShoppingBag,
  X,
} from 'lucide-react';
import { APP_IDENTITY, formatRupiah } from '../config/appConfig';
import {
  buildSalesReport,
  createDefaultReportFilter,
  getAvailableReportYears,
  getCurrentLocalMonthKey,
  getTodayLocalDateKey,
  ReportFilterConfig,
  ReportPeriodType,
} from '../services/reportService';
import {
  exportReportToExcel,
  exportReportToPdf,
} from '../services/reportExportService';
import {
  loadTransactions,
  TRANSACTIONS_STORAGE_KEY,
  TRANSACTIONS_UPDATED_EVENT,
} from '../services/transactionService';
import { SaleTransaction } from '../types/transaction';
import { ReceiptModal } from './ReceiptModal';
import { SalesChart } from './SalesChart';

interface ReportsPageProps {
  onOpenCashier?: () => void;
}

const PERIOD_TABS: { id: ReportPeriodType; label: string }[] = [
  { id: 'harian', label: 'Harian' },
  { id: 'mingguan', label: 'Mingguan' },
  { id: 'bulanan', label: 'Bulanan' },
  { id: 'tahunan', label: 'Tahunan' },
  { id: 'rentang', label: 'Rentang Tanggal' },
];

function formatDateTimeId(isoString: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

export function ReportsPage({ onOpenCashier }: ReportsPageProps) {
  const [transactions, setTransactions] = useState<SaleTransaction[]>(() =>
    loadTransactions()
  );
  const [filter, setFilter] = useState<ReportFilterConfig>(() =>
    createDefaultReportFilter()
  );
  const [showEmptyPeriodRows, setShowEmptyPeriodRows] = useState(false);
  const [selectedTransaction, setSelectedTransaction] =
    useState<SaleTransaction | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const refreshTransactions = useCallback(() => {
    setTransactions(loadTransactions());
  }, []);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === TRANSACTIONS_STORAGE_KEY) {
        refreshTransactions();
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshTransactions();
      }
    };

    window.addEventListener(TRANSACTIONS_UPDATED_EVENT, refreshTransactions);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', refreshTransactions);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener(TRANSACTIONS_UPDATED_EVENT, refreshTransactions);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', refreshTransactions);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [refreshTransactions]);

  const availableYears = useMemo(
    () => getAvailableReportYears(transactions),
    [transactions]
  );

  const report = useMemo(
    () => buildSalesReport(transactions, filter),
    [transactions, filter]
  );

  const visiblePeriodBuckets = useMemo(() => {
    if (
      showEmptyPeriodRows ||
      report.period === 'mingguan' ||
      report.period === 'tahunan'
    ) {
      return report.buckets;
    }
    return report.buckets.filter((b) => b.transactionCount > 0);
  }, [report.buckets, report.period, showEmptyPeriodRows]);

  const maxProductQty =
    report.topProducts.length > 0 ? report.topProducts[0].quantitySold : 1;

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
    const filename = exportReportToPdf(report);
    setExportNotice(`Berkas PDF "${filename}" berhasil diunduh.`);
  };

  const handleDownloadExcel = () => {
    const filename = exportReportToExcel(report);
    setExportNotice(`Berkas Excel "${filename}" berhasil diunduh.`);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header Halaman & Tombol Cetak / Unduh */}
      <section className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 no-print">
        <div>
          <h2 className="font-display text-2xl font-bold text-neutral-900">
            Laporan Penjualan
          </h2>
          <p className="text-sm text-neutral-600 mt-1">
            Pantau hasil penjualan toko berdasarkan catatan nota nyata secara otomatis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handlePrint}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-neutral-800 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-[#134E3A]" />
            <span>Cetak</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#134E3A] bg-white hover:bg-[#F5F7F6] text-[#134E3A] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[#C89B3C]" />
            <span>Unduh PDF</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadExcel}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#E5C16C]" />
            <span>Unduh Excel</span>
          </button>
        </div>
      </section>

      {/* Notifikasi Unduhan */}
      {exportNotice && (
        <div
          role="status"
          className="rounded-xl bg-[#ECFDF5] border border-[#134E3A]/20 px-4 py-3 flex items-center justify-between gap-3 text-sm text-[#134E3A] no-print"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="font-medium">{exportNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setExportNotice(null)}
            aria-label="Tutup pemberitahuan"
            className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg hover:bg-[#134E3A]/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Pemilih Periode & Tanggal */}
      <section className="rounded-2xl bg-white border border-neutral-200 p-4 sm:p-5 space-y-4 no-print">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          {/* Tab Periode */}
          <div
            role="tablist"
            aria-label="Jenis periode laporan"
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

          {/* Pilihan Waktu Spesifik */}
          <div className="flex flex-wrap items-center gap-2.5">
            {(filter.period === 'harian' || filter.period === 'mingguan') && (
              <div className="flex items-center gap-2">
                <label
                  htmlFor="report-date-picker"
                  className="text-xs font-medium text-neutral-600 whitespace-nowrap"
                >
                  {filter.period === 'harian'
                    ? 'Pilih Tanggal:'
                    : 'Acuan Minggu:'}
                </label>
                <div className="relative">
                  <Calendar
                    className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="report-date-picker"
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
                  htmlFor="report-month-picker"
                  className="text-xs font-medium text-neutral-600 whitespace-nowrap"
                >
                  Pilih Bulan:
                </label>
                <input
                  id="report-month-picker"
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
                  htmlFor="report-year-picker"
                  className="text-xs font-medium text-neutral-600 whitespace-nowrap"
                >
                  Pilih Tahun:
                </label>
                <select
                  id="report-year-picker"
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
                    htmlFor="report-start-date"
                    className="text-xs font-medium text-neutral-600 whitespace-nowrap"
                  >
                    Dari:
                  </label>
                  <input
                    id="report-start-date"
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
                    htmlFor="report-end-date"
                    className="text-xs font-medium text-neutral-600 whitespace-nowrap"
                  >
                    Sampai:
                  </label>
                  <input
                    id="report-end-date"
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

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-100 text-xs text-neutral-600">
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

      {/* Area Konten Utama Laporan (Dapat Dicetak) */}
      <div id="kasirku-report-print" className="space-y-5">
        {/* Kop Surat Cetak (Tampil Saat Print) */}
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
              <p>Dicetak: {formatDateTimeId(new Date().toISOString())}</p>
            </div>
          </div>
        </div>

        {/* 4 Kartu Ringkasan Utama */}
        <section
          aria-label="Ringkasan Hasil Penjualan"
          className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
        >
          <div className="rounded-2xl bg-white border border-neutral-200 p-4 sm:p-5">
            <p className="text-xs font-medium text-neutral-500">
              Total Penjualan
            </p>
            <p className="font-display text-xl sm:text-2xl font-bold text-[#134E3A] mt-1.5 font-mono tabular-nums break-words">
              {formatRupiah(report.totalSales)}
            </p>
            <p className="text-xs text-neutral-500 mt-1 tabular-nums">
              {report.totalDiscount > 0
                ? `Termasuk potongan ${formatRupiah(report.totalDiscount)}`
                : 'Pendapatan bersih (IDR)'}
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-neutral-200 p-4 sm:p-5">
            <p className="text-xs font-medium text-neutral-500">
              Jumlah Transaksi
            </p>
            <p className="font-display text-xl sm:text-2xl font-bold text-neutral-900 mt-1.5 tabular-nums">
              {report.transactionCount}
            </p>
            <p className="text-xs text-neutral-500 mt-1">
              Nota berhasil diproses
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-neutral-200 p-4 sm:p-5">
            <p className="text-xs font-medium text-neutral-500">
              Barang Terjual
            </p>
            <p className="font-display text-xl sm:text-2xl font-bold text-neutral-900 mt-1.5 tabular-nums">
              {report.totalItemsSold}
            </p>
            <p className="text-xs text-neutral-500 mt-1">
              Total unit dibeli pelanggan
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-neutral-200 p-4 sm:p-5">
            <p className="text-xs font-medium text-neutral-500">
              Rata-Rata Belanja
            </p>
            <p className="font-display text-xl sm:text-2xl font-bold text-neutral-900 mt-1.5 font-mono tabular-nums break-words">
              {formatRupiah(report.averageTransaction)}
            </p>
            <p className="text-xs text-neutral-500 mt-1">
              Nominal per nota
            </p>
          </div>
        </section>

        {/* Grafik Penjualan */}
        <SalesChart
          buckets={report.buckets}
          periodRangeLabel={report.periodRangeLabel}
          hasTransactions={report.transactionCount > 0}
          onOpenCashier={onOpenCashier}
        />

        {/* Barang Terlaris & Rincian Waktu */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Barang Terlaris */}
          <section className="lg:col-span-5 rounded-2xl bg-white border border-neutral-200 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-bold text-neutral-900">
                  Barang Terlaris
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Urutan produk paling diminati pelanggan
                </p>
              </div>
              <Award className="w-5 h-5 text-[#C89B3C] shrink-0" />
            </div>

            {report.topProducts.length === 0 ? (
              <div className="rounded-xl bg-[#F5F7F6] px-4 py-8 text-center space-y-2">
                <ShoppingBag className="w-8 h-8 text-neutral-400 mx-auto" />
                <p className="text-xs sm:text-sm font-medium text-neutral-700">
                  Belum ada item terjual pada waktu ini
                </p>
              </div>
            ) : (
              <ol className="space-y-3.5">
                {report.topProducts.slice(0, 8).map((item, idx) => {
                  const pct = Math.max(
                    6,
                    Math.round((item.quantitySold / maxProductQty) * 100)
                  );
                  return (
                    <li key={`${item.productId}-${item.code}`} className="space-y-1.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={`w-6 h-6 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                              idx === 0
                                ? 'bg-[#C89B3C] text-white'
                                : 'bg-[#F5F7F6] text-neutral-700'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-neutral-900 truncate">
                              {item.name}
                            </p>
                            <p className="text-xs text-neutral-500 font-mono">
                              {item.code} · {item.transactionCount} nota
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="text-sm font-bold text-[#134E3A] tabular-nums">
                            {item.quantitySold} unit
                          </p>
                          <p className="text-xs font-mono text-neutral-600 tabular-nums">
                            {formatRupiah(item.grossSales)}
                          </p>
                        </div>
                      </div>

                      <div className="h-1.5 w-full rounded-full bg-[#F5F7F6] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            idx === 0 ? 'bg-[#C89B3C]' : 'bg-[#134E3A]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          {/* Rincian Penjualan per Waktu */}
          <section className="lg:col-span-7 rounded-2xl bg-white border border-neutral-200 overflow-hidden">
            <div className="p-5 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-neutral-900">
                  Rincian per Periode
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Rekap pemasukan serta frekuensi belanja pada {report.periodRangeLabel}
                </p>
              </div>

              {(report.period === 'harian' ||
                report.period === 'bulanan' ||
                report.period === 'rentang') &&
                report.buckets.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowEmptyPeriodRows((prev) => !prev)}
                    className="text-xs font-semibold text-[#134E3A] hover:underline whitespace-nowrap cursor-pointer no-print"
                  >
                    {showEmptyPeriodRows
                      ? 'Hanya Waktu Aktif'
                      : 'Tampilkan Semua Waktu'}
                  </button>
                )}
            </div>

            {visiblePeriodBuckets.length === 0 ? (
              <div className="p-8 text-center text-sm text-neutral-600">
                Belum ada aktivitas belanja pada rentang yang dipilih.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F5F7F6] border-b border-neutral-200 text-xs font-semibold text-neutral-600">
                      <th className="py-3 px-4">Waktu</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">
                        Transaksi
                      </th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">
                        Unit
                      </th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">
                        Total Omzet
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 text-sm">
                    {visiblePeriodBuckets.map((bucket) => (
                      <tr
                        key={bucket.key}
                        className="hover:bg-[#F5F7F6]/60 transition-colors"
                      >
                        <td className="py-3 px-4 font-medium text-neutral-900">
                          {bucket.fullLabel}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-neutral-700">
                          {bucket.transactionCount}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-neutral-700">
                          {bucket.itemsSold}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#134E3A] whitespace-nowrap">
                          {formatRupiah(bucket.totalSales)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* Daftar Nota pada Periode Terpilih */}
        <section className="rounded-2xl bg-white border border-neutral-200 overflow-hidden">
          <div className="p-5 border-b border-neutral-200 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-neutral-900">
                Daftar Nota Terkait
              </h3>
              <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">
                Menampilkan {report.transactions.length} catatan penjualan asli
              </p>
            </div>
            <Receipt className="w-5 h-5 text-[#134E3A] shrink-0" />
          </div>

          {report.transactions.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-medium text-neutral-700">
                Belum ada catatan penjualan pada periode ini
              </p>
              <p className="text-xs text-neutral-500">
                Setiap pembayaran baru dari kasir otomatis masuk ke daftar berikut.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F5F7F6] border-b border-neutral-200 text-xs font-semibold text-neutral-600">
                    <th className="py-3 px-4 whitespace-nowrap">Nomor Nota</th>
                    <th className="py-3 px-4 whitespace-nowrap">Waktu</th>
                    <th className="py-3 px-4 whitespace-nowrap">Kasir</th>
                    <th className="py-3 px-4 whitespace-nowrap">Metode</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">
                      Total
                    </th>
                    <th className="py-3 px-4 text-right whitespace-nowrap no-print">
                      Struk
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 text-sm">
                  {report.transactions.map((trx) => (
                    <tr
                      key={trx.id}
                      className="hover:bg-[#F5F7F6]/60 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-[#134E3A] whitespace-nowrap">
                        {trx.invoiceNumber}
                      </td>
                      <td className="py-3 px-4 text-xs text-neutral-600 whitespace-nowrap tabular-nums">
                        {formatDateTimeId(trx.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-neutral-800 whitespace-nowrap">
                        {trx.cashierName}
                      </td>
                      <td className="py-3 px-4 text-neutral-700 whitespace-nowrap">
                        {trx.paymentMethod}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-neutral-900 whitespace-nowrap">
                        {formatRupiah(trx.totalAmount)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap no-print">
                        <button
                          type="button"
                          onClick={() => setSelectedTransaction(trx)}
                          className="text-xs font-semibold text-[#134E3A] hover:underline cursor-pointer"
                        >
                          Lihat Detail
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {selectedTransaction && (
        <ReceiptModal
          transaction={selectedTransaction}
          onClose={() => setSelectedTransaction(null)}
          primaryActionLabel="Tutup Struk"
          isReprint
        />
      )}
    </div>
  );
}
