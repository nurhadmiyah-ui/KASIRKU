import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Calendar,
  Eye,
  Lock,
  Printer,
  Receipt,
  Search,
  ShoppingCart,
  X,
} from 'lucide-react';
import { formatRupiah } from '../config/appConfig';
import {
  filterTransactions,
  loadTransactions,
  TRANSACTIONS_STORAGE_KEY,
  TRANSACTIONS_UPDATED_EVENT,
} from '../services/transactionService';
import { SaleTransaction } from '../types/transaction';
import { ReceiptModal } from './ReceiptModal';

interface TransactionsPageProps {
  onOpenCashier?: () => void;
  onOpenReports?: () => void;
}

function formatDateOnlyId(isoString: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

function formatTimeOnlyId(isoString: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date(isoString));
  } catch {
    return '';
  }
}

export function TransactionsPage({
  onOpenCashier,
  onOpenReports,
}: TransactionsPageProps) {
  const [transactions, setTransactions] = useState<SaleTransaction[]>(() =>
    loadTransactions()
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedTransaction, setSelectedTransaction] =
    useState<SaleTransaction | null>(null);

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

  const filtered = useMemo(
    () => filterTransactions(transactions, searchQuery, dateFilter),
    [transactions, searchQuery, dateFilter]
  );

  const totalSalesAll = useMemo(
    () => transactions.reduce((sum, trx) => sum + trx.totalAmount, 0),
    [transactions]
  );

  const totalSalesFiltered = useMemo(
    () => filtered.reduce((sum, trx) => sum + trx.totalAmount, 0),
    [filtered]
  );

  const averageAmount =
    transactions.length > 0
      ? Math.round(totalSalesAll / transactions.length)
      : 0;

  const hasActiveFilter = searchQuery.trim() !== '' || dateFilter.trim() !== '';

  const handleResetFilters = () => {
    setSearchQuery('');
    setDateFilter('');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header Halaman */}
      <section className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-neutral-900">
            Riwayat Transaksi
          </h2>
          <p className="text-sm text-neutral-600 mt-1">
            Catatan penjualan tersimpan permanen dari nota terbaru ke lama dan tidak dapat diubah.
          </p>
        </div>

        {(onOpenCashier || onOpenReports) && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onOpenReports && (
              <button
                type="button"
                onClick={onOpenReports}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-neutral-800 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BarChart3 className="w-4 h-4 text-[#134E3A]" />
                <span>Lihat Laporan</span>
              </button>
            )}
            {onOpenCashier && (
              <button
                type="button"
                onClick={onOpenCashier}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4 text-[#E5C16C]" />
                <span>Buka Kasir</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Ringkasan Seluruh Transaksi & Total Penjualan */}
      <section
        aria-label="Ringkasan Riwayat Transaksi"
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        <div className="rounded-2xl bg-white border border-neutral-200 p-5">
          <p className="text-xs font-medium text-neutral-500">
            Jumlah Seluruh Transaksi
          </p>
          <p className="font-display text-2xl font-bold text-[#134E3A] mt-1 tabular-nums">
            {transactions.length}
          </p>
          <p className="text-xs text-neutral-500 mt-1 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#C89B3C] shrink-0" />
            <span>Tercatat permanen di sistem</span>
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-neutral-200 p-5">
          <p className="text-xs font-medium text-neutral-500">
            Total Penjualan
          </p>
          <p className="font-display text-2xl font-bold text-[#134E3A] mt-1 font-mono tabular-nums">
            {formatRupiah(totalSalesAll)}
          </p>
          <p className="text-xs text-neutral-500 mt-1">
            Akumulasi omzet Rupiah (IDR)
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-neutral-200 p-5">
          <p className="text-xs font-medium text-neutral-500">
            {hasActiveFilter ? 'Hasil Saring Aktif' : 'Rata-Rata Nilai Nota'}
          </p>
          <p className="font-display text-2xl font-bold text-neutral-900 mt-1 font-mono tabular-nums">
            {hasActiveFilter
              ? formatRupiah(totalSalesFiltered)
              : formatRupiah(averageAmount)}
          </p>
          <p className="text-xs text-neutral-500 mt-1 tabular-nums">
            {hasActiveFilter
              ? `${filtered.length} nota cocok ditemukan`
              : 'Nominal per catatan belanja'}
          </p>
        </div>
      </section>

      {/* Pencarian Nomor Transaksi & Filter Tanggal */}
      <section className="rounded-2xl bg-white border border-neutral-200 p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nomor transaksi (contoh: TRX-2026...), kasir, atau barang..."
              aria-label="Cari nomor transaksi"
              className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
            <div className="relative flex-1 md:w-52">
              <Calendar
                className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                aria-label="Pilih tanggal transaksi"
                className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
              />
            </div>
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter('')}
                aria-label="Hapus pilihan tanggal"
                className="min-h-[44px] px-3 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-xs font-medium text-neutral-700 whitespace-nowrap cursor-pointer"
              >
                Semua Hari
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500">
          <span className="tabular-nums">
            Menampilkan{' '}
            <strong className="font-semibold text-neutral-800">
              {filtered.length}
            </strong>{' '}
            dari{' '}
            <strong className="font-semibold text-neutral-800">
              {transactions.length}
            </strong>{' '}
            nota (terbaru di atas)
          </span>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-[#134E3A] hover:underline font-medium cursor-pointer"
            >
              Reset Filter
            </button>
          )}
        </div>
      </section>

      {/* Daftar Transaksi */}
      {filtered.length === 0 ? (
        <section className="rounded-2xl bg-white border border-neutral-200 p-8 sm:p-12 text-center space-y-3">
          <Receipt className="w-10 h-10 text-[#134E3A] mx-auto" />
          <h3 className="font-display text-lg font-bold text-neutral-900">
            {transactions.length === 0
              ? 'Belum ada transaksi penjualan'
              : 'Transaksi tidak ditemukan'}
          </h3>
          <p className="text-sm text-neutral-600 max-w-md mx-auto">
            {transactions.length === 0
              ? 'Setiap nota yang diproses melalui menu Kasir otomatis tersimpan permanen di sini.'
              : 'Tidak ada data penjualan sesuai nomor nota atau tanggal pilihan Anda.'}
          </p>
          {transactions.length === 0 && onOpenCashier ? (
            <button
              type="button"
              onClick={onOpenCashier}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4 text-[#E5C16C]" />
              <span>Mulai Transaksi Kasir</span>
            </button>
          ) : (
            hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-sm font-medium text-neutral-800 cursor-pointer"
              >
                Tampilkan Semua Nota
              </button>
            )
          )}
        </section>
      ) : (
        <>
          {/* Tabel Desktop & Tablet */}
          <section className="hidden md:block rounded-2xl bg-white border border-neutral-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F5F7F6] border-b border-neutral-200 text-xs font-semibold text-neutral-600">
                    <th className="py-3.5 px-4 whitespace-nowrap">
                      Nomor Transaksi
                    </th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Tanggal</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Jam</th>
                    <th className="py-3.5 px-4">Kasir &amp; Metode</th>
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">
                      Jumlah Item
                    </th>
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">
                      Total Pembayaran
                    </th>
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">
                      Struk &amp; Detail
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 text-sm">
                  {filtered.map((trx) => {
                    const totalQty = trx.items.reduce(
                      (sum, item) => sum + item.quantity,
                      0
                    );
                    return (
                      <tr
                        key={trx.id}
                        onClick={() => setSelectedTransaction(trx)}
                        className="hover:bg-[#F5F7F6]/70 transition-colors cursor-pointer"
                      >
                        <td className="py-3.5 px-4 font-mono text-xs font-bold text-[#134E3A] whitespace-nowrap">
                          {trx.invoiceNumber}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-neutral-700 whitespace-nowrap tabular-nums">
                          {formatDateOnlyId(trx.createdAt)}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-neutral-600 whitespace-nowrap tabular-nums">
                          {formatTimeOnlyId(trx.createdAt)}
                        </td>
                        <td className="py-3.5 px-4 text-neutral-800">
                          <span className="font-medium block">
                            {trx.cashierName}
                          </span>
                          <span className="text-xs text-neutral-500">
                            {trx.paymentMethod}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-neutral-700 whitespace-nowrap">
                          {totalQty} barang
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-neutral-900 whitespace-nowrap">
                          {formatRupiah(trx.totalAmount)}
                        </td>
                        <td
                          className="py-3.5 px-4 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedTransaction(trx)}
                            className="min-h-[36px] px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-xs font-semibold text-[#134E3A] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#C89B3C]" />
                            <span>Lihat &amp; Cetak</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Kartu Mobile */}
          <section className="md:hidden space-y-3" aria-label="Riwayat Transaksi Mobile">
            {filtered.map((trx) => {
              const totalQty = trx.items.reduce(
                (sum, item) => sum + item.quantity,
                0
              );
              return (
                <article
                  key={trx.id}
                  onClick={() => setSelectedTransaction(trx)}
                  className="rounded-2xl bg-white border border-neutral-200 p-4 space-y-3 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-sm font-bold text-[#134E3A] block">
                        {trx.invoiceNumber}
                      </span>
                      <span className="text-xs text-neutral-500 tabular-nums">
                        {formatDateOnlyId(trx.createdAt)} ·{' '}
                        {formatTimeOnlyId(trx.createdAt)}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums text-base font-bold text-neutral-900 shrink-0">
                      {formatRupiah(trx.totalAmount)}
                    </span>
                  </div>

                  <div
                    className="flex items-center justify-between gap-2 text-xs text-neutral-600 pt-2 border-t border-neutral-100"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="truncate">
                      {totalQty} barang · {trx.paymentMethod} · {trx.cashierName}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedTransaction(trx)}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-xs font-semibold text-[#134E3A] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5 text-[#C89B3C]" />
                      <span>Detail &amp; Struk</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        </>
      )}

      {/* Modal Detail & Cetak Ulang Struk */}
      <ReceiptModal
        transaction={selectedTransaction}
        onClose={() => setSelectedTransaction(null)}
        primaryActionLabel="Tutup"
        isReprint
      />
    </div>
  );
}
