import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertOctagon,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  History,
  Minus,
  PackageCheck,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { formatRupiah } from '../config/appConfig';
import { addManualFinanceEntry } from '../services/financeService';
import {
  adjustProductStock,
  DEFAULT_MIN_STOCK_THRESHOLD,
  filterProductsByStockStatus,
  getStockStatus,
  getStockStatusLabel,
  loadMinStockThreshold,
  loadProducts,
  loadStockHistory,
  recordOutgoingStock,
  saveMinStockThreshold,
  summarizeProducts,
} from '../services/productService';
import { INVENTORY_PURCHASE_CATEGORY } from '../types/finance';
import {
  Product,
  StockMovementRecord,
  StockMovementType,
  StockStatusFilter,
} from '../types/product';

interface StockManagementPageProps {
  initialFilter?: StockStatusFilter;
}

type StockPageTab = 'status' | 'riwayat-keluar' | 'riwayat';
type HistoryTypeFilter = 'semua' | StockMovementType;

function getTodayDateInputValue(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDateTimeId(isoString: string, movementDate?: string): string {
  if (movementDate) {
    try {
      const [year, month, day] = movementDate.split('-').map(Number);
      if (year && month && day) {
        return new Intl.DateTimeFormat('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }).format(new Date(year, month - 1, day));
      }
    } catch {
      return movementDate;
    }
  }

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

export function StockManagementPage({
  initialFilter = 'semua',
}: StockManagementPageProps) {
  const [products, setProducts] = useState<Product[]>(() => loadProducts());
  const [history, setHistory] = useState<StockMovementRecord[]>(() =>
    loadStockHistory()
  );
  const [minThreshold, setMinThreshold] = useState<number>(() =>
    loadMinStockThreshold()
  );
  const [thresholdInput, setThresholdInput] = useState<string>(() =>
    String(loadMinStockThreshold())
  );
  const [thresholdError, setThresholdError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<StockPageTab>('status');
  const [statusFilter, setStatusFilter] =
    useState<StockStatusFilter>(initialFilter);
  const [searchQuery, setSearchQuery] = useState('');

  const [historyFilter, setHistoryFilter] = useState<HistoryTypeFilter>('semua');
  const [historySearch, setHistorySearch] = useState('');

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // State modal Tambah Stok / Stok Masuk
  const [isRestockModalOpen, setIsRestockModalOpen] = useState(false);
  const [selectedRestockProductId, setSelectedRestockProductId] =
    useState<string>('');
  const [restockQtyText, setRestockQtyText] = useState('10');
  const [restockReason, setRestockReason] = useState('Restok barang masuk');
  const [recordRestockAsExpense, setRecordRestockAsExpense] = useState(false);
  const [restockError, setRestockError] = useState<string | null>(null);

  // State modal Formulir Stok Keluar
  const [isOutgoingModalOpen, setIsOutgoingModalOpen] = useState(false);
  const [selectedOutgoingProductId, setSelectedOutgoingProductId] =
    useState<string>('');
  const [outgoingQtyText, setOutgoingQtyText] = useState('1');
  const [outgoingDate, setOutgoingDate] = useState<string>(() =>
    getTodayDateInputValue()
  );
  const [outgoingReason, setOutgoingReason] = useState('');
  const [outgoingError, setOutgoingError] = useState<string | null>(null);

  useEffect(() => {
    setStatusFilter(initialFilter);
    if (initialFilter !== 'semua') {
      setActiveTab('status');
    }
  }, [initialFilter]);

  const summary = useMemo(
    () => summarizeProducts(products, minThreshold),
    [products, minThreshold]
  );

  const filteredProducts = useMemo(
    () =>
      filterProductsByStockStatus(
        products,
        statusFilter,
        minThreshold,
        searchQuery
      ),
    [products, statusFilter, minThreshold, searchQuery]
  );

  const outgoingHistory = useMemo(
    () => history.filter((item) => item.type === 'keluar'),
    [history]
  );

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    const effectiveFilter: HistoryTypeFilter =
      activeTab === 'riwayat-keluar' ? 'keluar' : historyFilter;

    return history.filter((item) => {
      const matchesType =
        effectiveFilter === 'semua' || item.type === effectiveFilter;
      const matchesQuery =
        q.length === 0 ||
        item.productName.toLowerCase().includes(q) ||
        item.productCode.toLowerCase().includes(q) ||
        item.reason.toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [history, historyFilter, historySearch, activeTab]);

  const historySummary = useMemo(() => {
    const incomingCount = history.filter((h) => h.type === 'masuk').length;
    const outgoingCount = history.filter((h) => h.type === 'keluar').length;
    return { total: history.length, incomingCount, outgoingCount };
  }, [history]);

  const selectedRestockProduct = useMemo(
    () => products.find((p) => p.id === selectedRestockProductId) ?? null,
    [products, selectedRestockProductId]
  );

  const selectedOutgoingProduct = useMemo(
    () => products.find((p) => p.id === selectedOutgoingProductId) ?? null,
    [products, selectedOutgoingProductId]
  );

  const handleSaveThreshold = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = Number(thresholdInput);
    if (
      thresholdInput.trim() === '' ||
      Number.isNaN(parsed) ||
      !Number.isInteger(parsed) ||
      parsed < 1
    ) {
      setThresholdError('Masukkan angka bulat minimal 1 unit.');
      return;
    }

    const saved = saveMinStockThreshold(parsed);
    setMinThreshold(saved);
    setThresholdInput(String(saved));
    setThresholdError(null);
    setFeedback({
      type: 'success',
      message: `Batas minimum stok diperbarui menjadi ${saved} unit. Seluruh status produk disesuaikan otomatis.`,
    });
  };

  const handleResetThreshold = () => {
    const saved = saveMinStockThreshold(DEFAULT_MIN_STOCK_THRESHOLD);
    setMinThreshold(saved);
    setThresholdInput(String(saved));
    setThresholdError(null);
    setFeedback({
      type: 'success',
      message: `Batas minimum stok dikembalikan ke standar awal (${saved} unit).`,
    });
  };

  const openRestockModal = (product?: Product) => {
    const defaultTarget = product ?? products[0] ?? null;
    setSelectedRestockProductId(defaultTarget?.id ?? '');
    setRestockQtyText('10');
    setRestockReason('Restok barang masuk');
    setRecordRestockAsExpense(false);
    setRestockError(null);
    setIsRestockModalOpen(true);
  };

  const handleConfirmRestock = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedRestockProduct) {
      setRestockError('Pilih produk terlebih dahulu.');
      return;
    }

    const qty = Number(restockQtyText);
    if (
      restockQtyText.trim() === '' ||
      Number.isNaN(qty) ||
      !Number.isInteger(qty) ||
      qty <= 0
    ) {
      setRestockError('Masukkan jumlah stok masuk minimal 1 unit.');
      return;
    }

    const result = adjustProductStock(
      products,
      selectedRestockProduct.id,
      qty,
      'restock',
      undefined,
      restockReason.trim() || 'Penambahan stok masuk'
    );
    if (!result.ok) {
      setRestockError(result.error ?? 'Gagal menambahkan stok.');
      return;
    }

    const updated = result.updatedProduct!;
    let expenseNote = '';
    if (recordRestockAsExpense && updated.buyPrice > 0) {
      const totalPurchaseCost = qty * updated.buyPrice;
      const finRes = addManualFinanceEntry({
        type: 'pengeluaran',
        date: getTodayDateInputValue(),
        category: INVENTORY_PURCHASE_CATEGORY,
        amount: totalPurchaseCost,
        description: `Pembelian stok ${updated.name} (${qty} unit × ${formatRupiah(updated.buyPrice)})`,
      });
      if (finRes.ok) {
        expenseNote = ` · Pengeluaran ${formatRupiah(totalPurchaseCost)} tercatat di Keuangan.`;
      }
    }

    setProducts(result.products);
    setHistory(loadStockHistory());
    const nextStatus = getStockStatusLabel(
      getStockStatus(updated.stock, minThreshold)
    );
    setIsRestockModalOpen(false);
    setFeedback({
      type: 'success',
      message: `Penambahan "${updated.name}" (+${qty} unit) berhasil dicatat. Total stok kini ${updated.stock} · Status: ${nextStatus}${expenseNote}`,
    });
  };

  const openOutgoingModal = (product?: Product) => {
    const firstAvailable =
      products.find((item) => item.stock > 0) ?? products[0] ?? null;
    const defaultTarget = product ?? firstAvailable;
    setSelectedOutgoingProductId(defaultTarget?.id ?? '');
    setOutgoingQtyText('1');
    setOutgoingDate(getTodayDateInputValue());
    setOutgoingReason('');
    setOutgoingError(null);
    setIsOutgoingModalOpen(true);
  };

  const handleCloseOutgoingModal = () => {
    setIsOutgoingModalOpen(false);
    setOutgoingError(null);
  };

  const handleConfirmOutgoing = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedOutgoingProduct) {
      setOutgoingError('Pilih produk terlebih dahulu.');
      return;
    }

    const qty = Number(outgoingQtyText);
    if (
      outgoingQtyText.trim() === '' ||
      Number.isNaN(qty) ||
      !Number.isInteger(qty) ||
      qty <= 0
    ) {
      setOutgoingError('Masukkan jumlah stok keluar berupa angka bulat minimal 1 unit.');
      return;
    }

    const result = recordOutgoingStock(products, {
      productId: selectedOutgoingProduct.id,
      quantity: qty,
      date: outgoingDate,
      reason: outgoingReason,
    });

    if (!result.ok) {
      setOutgoingError(result.error ?? 'Gagal memproses stok keluar.');
      return;
    }

    setProducts(result.products);
    setHistory(loadStockHistory());
    const updated = result.updatedProduct!;
    const nextStatus = getStockStatusLabel(
      getStockStatus(updated.stock, minThreshold)
    );
    setIsOutgoingModalOpen(false);
    setOutgoingError(null);
    setFeedback({
      type: 'success',
      message: `Pengeluaran "${updated.name}" (-${qty} unit) berhasil disimpan. Sisa stok kini ${updated.stock} · Status: ${nextStatus}.`,
    });
  };

  const filterTabs: { id: StockStatusFilter; label: string; count: number }[] = [
    { id: 'semua', label: 'Semua', count: summary.totalProducts },
    { id: 'bermasalah', label: 'Bermasalah', count: summary.warningCount },
    { id: 'menipis', label: 'Menipis', count: summary.lowStockCount },
    { id: 'habis', label: 'Habis', count: summary.outOfStockCount },
    { id: 'aman', label: 'Aman', count: summary.safeStockCount },
  ];

  const parsedRestockQty = Number(restockQtyText);
  const isValidRestockQty =
    restockQtyText.trim() !== '' &&
    !Number.isNaN(parsedRestockQty) &&
    Number.isInteger(parsedRestockQty) &&
    parsedRestockQty > 0;

  const parsedOutgoingQty = Number(outgoingQtyText);
  const isValidOutgoingQty =
    outgoingQtyText.trim() !== '' &&
    !Number.isNaN(parsedOutgoingQty) &&
    Number.isInteger(parsedOutgoingQty) &&
    parsedOutgoingQty > 0;

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header Halaman Stok Barang */}
      <section className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-neutral-900">
            Pengelolaan &amp; Riwayat Stok Barang
          </h2>
          <p className="text-sm text-neutral-600 mt-1">
            Kelola barang masuk, catat pengeluaran, atur batas minimum, dan pantau riwayat pergerakan stok.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => openRestockModal()}
            disabled={products.length === 0}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#E5C16C]" />
            <span>Stok Masuk</span>
          </button>

          <button
            type="button"
            onClick={() => openOutgoingModal()}
            disabled={products.length === 0}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#134E3A] bg-white hover:bg-[#F5F7F6] disabled:opacity-50 disabled:cursor-not-allowed text-[#134E3A] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Minus className="w-4 h-4 text-[#C89B3C]" />
            <span>Stok Keluar</span>
          </button>
        </div>
      </section>

      {/* Ringkasan Status Stok */}
      <section
        aria-label="Ringkasan Status Stok"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
      >
        <div className="rounded-2xl bg-white border border-neutral-200 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-neutral-500">
              Total Produk
            </span>
            <PackageCheck className="w-4 h-4 text-[#134E3A]" />
          </div>
          <p className="font-display text-2xl font-bold text-neutral-900 mt-1.5 tabular-nums">
            {summary.totalProducts}
          </p>
          <p className="text-xs text-neutral-600 mt-1 tabular-nums">
            Total {summary.totalStock} unit tersimpan
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-neutral-200 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-neutral-500">
              Stok Aman
            </span>
            <CheckCircle2 className="w-4 h-4 text-[#134E3A]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#134E3A] mt-1.5 tabular-nums">
            {summary.safeStockCount}
          </p>
          <p className="text-xs text-neutral-600 mt-1 tabular-nums">
            Di atas {minThreshold} unit
          </p>
        </div>

        <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-amber-900">
              Stok Menipis
            </span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <p className="font-display text-2xl font-bold text-amber-800 mt-1.5 tabular-nums">
            {summary.lowStockCount}
          </p>
          <p className="text-xs text-amber-800 mt-1 tabular-nums">
            Stok 1–{minThreshold} unit
          </p>
        </div>

        <div className="rounded-2xl bg-red-50/70 border border-red-200 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-red-900">
              Stok Habis
            </span>
            <AlertOctagon className="w-4 h-4 text-red-600" />
          </div>
          <p className="font-display text-2xl font-bold text-red-700 mt-1.5 tabular-nums">
            {summary.outOfStockCount}
          </p>
          <p className="text-xs text-red-800 mt-1">
            Status HABIS (blokir transaksi)
          </p>
        </div>
      </section>

      {/* Switcher Tampilan Utama */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white border border-neutral-200 rounded-2xl w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('status')}
          className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'status'
              ? 'bg-[#134E3A] text-white'
              : 'text-neutral-600 hover:text-neutral-900 hover:bg-[#F5F7F6]'
          }`}
        >
          <PackageCheck className="w-4 h-4" />
          <span>Status &amp; Daftar Stok</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('riwayat-keluar')}
          className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
            activeTab === 'riwayat-keluar'
              ? 'bg-[#134E3A] text-white'
              : 'text-neutral-600 hover:text-neutral-900 hover:bg-[#F5F7F6]'
          }`}
        >
          <ArrowUpRight className="w-4 h-4" />
          <span>Riwayat Stok Keluar ({historySummary.outgoingCount})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setHistoryFilter('semua');
            setActiveTab('riwayat');
          }}
          className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
            activeTab === 'riwayat'
              ? 'bg-[#134E3A] text-white'
              : 'text-neutral-600 hover:text-neutral-900 hover:bg-[#F5F7F6]'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Semua Riwayat ({historySummary.total})</span>
        </button>
      </div>

      {/* Notifikasi Aksi / Pembaruan Otomatis */}
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 text-sm ${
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
            aria-label="Tutup notifikasi"
            className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {activeTab === 'status' ? (
        <>
          {/* Pengaturan Batas Minimum Stok */}
          <section className="rounded-2xl bg-white border border-neutral-200 p-4 sm:p-5">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#F5F7F6] border border-neutral-200 text-[#134E3A] flex items-center justify-center shrink-0">
                  <SlidersHorizontal className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-neutral-900">
                    Pengaturan Batas Minimum Stok
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
                    Produk dengan stok sama atau di bawah{' '}
                    <strong className="font-semibold text-neutral-900 tabular-nums">
                      {minThreshold} unit
                    </strong>{' '}
                    otomatis masuk daftar peringatan Menipis.
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleSaveThreshold}
                noValidate
                className="flex flex-wrap items-start sm:items-center gap-2.5"
              >
                <div>
                  <label htmlFor="min-stock-threshold" className="sr-only">
                    Batas minimum stok (unit)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="min-stock-threshold"
                      type="number"
                      min={1}
                      step={1}
                      inputMode="numeric"
                      value={thresholdInput}
                      onChange={(e) => {
                        setThresholdInput(e.target.value);
                        if (thresholdError) setThresholdError(null);
                      }}
                      className="w-24 min-h-[42px] px-3 py-2 rounded-xl border border-neutral-300 bg-white text-sm font-mono tabular-nums text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                    />
                    <span className="text-xs text-neutral-500">unit</span>
                  </div>
                  {thresholdError && (
                    <p className="text-xs text-red-600 mt-1">{thresholdError}</p>
                  )}
                </div>

                <button
                  type="submit"
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer"
                >
                  Simpan Batas
                </button>

                {minThreshold !== DEFAULT_MIN_STOCK_THRESHOLD && (
                  <button
                    type="button"
                    onClick={handleResetThreshold}
                    className="min-h-[42px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-xs font-medium text-neutral-700 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset ({DEFAULT_MIN_STOCK_THRESHOLD})</span>
                  </button>
                )}
              </form>
            </div>
          </section>

          {/* Filter Status & Pencarian */}
          <section className="rounded-2xl bg-white border border-neutral-200 p-4 space-y-3.5">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div
                role="tablist"
                aria-label="Filter status stok produk"
                className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F5F7F6] rounded-xl"
              >
                {filterTabs.map((tab) => {
                  const isActive = statusFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setStatusFilter(tab.id)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
                        isActive
                          ? 'bg-white text-[#134E3A] font-semibold shadow-xs'
                          : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      {tab.label} ({tab.count})
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full lg:w-72">
                <Search
                  className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama, kode, kategori..."
                  aria-label="Cari produk di daftar stok"
                  className="w-full min-h-[42px] pl-10 pr-9 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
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
            </div>

            <p className="text-xs text-neutral-500">
              Penambahan otomatis dijumlahkan ke jumlah sebelumnya. Pencatatan lewat formulir{' '}
              <strong className="font-semibold text-neutral-700">Stok Keluar</strong>{' '}
              akan memeriksa ketersediaan barang dan langsung mengurangi persediaan produk.
            </p>
          </section>

          {/* Daftar Produk & Status Stok */}
          {filteredProducts.length === 0 ? (
            <section className="rounded-2xl bg-white border border-neutral-200 p-8 sm:p-10 text-center space-y-3">
              <PackageCheck className="w-10 h-10 text-[#134E3A] mx-auto" />
              <h3 className="font-display text-lg font-bold text-neutral-900">
                {statusFilter === 'bermasalah' && summary.warningCount === 0
                  ? 'Tidak ada produk bermasalah'
                  : 'Tidak ada produk pada filter ini'}
              </h3>
              <p className="text-sm text-neutral-600 max-w-md mx-auto">
                {statusFilter === 'bermasalah' && summary.warningCount === 0
                  ? `Seluruh produk saat ini memiliki stok di atas batas minimum (${minThreshold} unit).`
                  : 'Ubah filter status atau kata pencarian untuk melihat daftar produk lainnya.'}
              </p>
              {statusFilter !== 'semua' && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('semua');
                    setSearchQuery('');
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-sm font-medium text-neutral-800 cursor-pointer"
                >
                  Tampilkan Semua Produk
                </button>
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
                        <th className="py-3.5 px-4 whitespace-nowrap">Kode Produk</th>
                        <th className="py-3.5 px-4">Nama Produk</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Kategori</th>
                        <th className="py-3.5 px-4 text-right whitespace-nowrap">
                          Stok Tersisa
                        </th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Status Stok</th>
                        <th className="py-3.5 px-4 text-right whitespace-nowrap">
                          Kelola Stok
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 text-sm">
                      {filteredProducts.map((product) => {
                        const status = getStockStatus(product.stock, minThreshold);
                        const statusLabel = getStockStatusLabel(status);
                        const isOut = status === 'habis';

                        return (
                          <tr
                            key={product.id}
                            className="hover:bg-[#F5F7F6]/60 transition-colors"
                          >
                            <td className="py-3.5 px-4 font-mono text-xs font-medium text-neutral-700 whitespace-nowrap">
                              {product.code}
                            </td>
                            <td className="py-3.5 px-4 font-medium text-neutral-900">
                              <div>{product.name}</div>
                              {isOut && (
                                <p className="text-xs text-red-700 mt-0.5">
                                  Tidak boleh diproses dalam transaksi
                                </p>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-neutral-600 whitespace-nowrap">
                              {product.category}
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-neutral-900 whitespace-nowrap">
                              {product.stock} unit
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              {status === 'habis' && (
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-700">
                                  <AlertOctagon className="w-4 h-4 shrink-0" />
                                  <span>HABIS</span>
                                </span>
                              )}
                              {status === 'menipis' && (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                                  <AlertTriangle className="w-4 h-4 shrink-0" />
                                  <span>{statusLabel}</span>
                                </span>
                              )}
                              {status === 'tersedia' && (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#134E3A]">
                                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                                  <span>{statusLabel}</span>
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => openRestockModal(product)}
                                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5 text-[#E5C16C]" />
                                  <span>Stok Masuk</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openOutgoingModal(product)}
                                  className="min-h-[36px] px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-xs font-semibold text-neutral-800 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                  <Minus className="w-3.5 h-3.5 text-[#C89B3C]" />
                                  <span>Stok Keluar</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Kartu Mobile */}
              <section className="md:hidden space-y-3" aria-label="Daftar Stok Mobile">
                {filteredProducts.map((product) => {
                  const status = getStockStatus(product.stock, minThreshold);
                  const statusLabel = getStockStatusLabel(status);
                  const isOut = status === 'habis';

                  return (
                    <article
                      key={product.id}
                      className="rounded-2xl bg-white border border-neutral-200 p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs text-neutral-500 font-mono">
                          {product.code}{' '}
                          <span className="font-sans">· {product.category}</span>
                        </p>
                        {status === 'habis' && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700 shrink-0">
                            <AlertOctagon className="w-3.5 h-3.5" />
                            <span>HABIS</span>
                          </span>
                        )}
                        {status === 'menipis' && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 shrink-0">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>{statusLabel}</span>
                          </span>
                        )}
                        {status === 'tersedia' && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#134E3A] shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{statusLabel}</span>
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 className="font-display text-base font-bold text-neutral-900">
                          {product.name}
                        </h3>
                        <p className="text-xs text-neutral-600 mt-1 tabular-nums">
                          Stok tersisa:{' '}
                          <strong className="font-semibold text-neutral-900">
                            {product.stock} unit
                          </strong>
                        </p>
                        {isOut && (
                          <p className="text-xs text-red-700 mt-1">
                            Tidak boleh diproses dalam transaksi.
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => openRestockModal(product)}
                          className="min-h-[44px] px-3 py-2 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5 text-[#E5C16C]" />
                          <span>Stok Masuk</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openOutgoingModal(product)}
                          className="min-h-[44px] px-3 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-xs font-semibold text-neutral-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5 text-[#C89B3C]" />
                          <span>Stok Keluar</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </section>
            </>
          )}

          {/* Daftar Riwayat Stok Keluar Terbaru */}
          <section className="rounded-2xl bg-white border border-neutral-200 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-neutral-900">
                  Daftar Riwayat Stok Keluar
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Catatan barang keluar terbaru beserta jumlah stok sebelum dan sesudahnya.
                </p>
              </div>
              {outgoingHistory.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('riwayat-keluar')}
                  className="self-start sm:self-center text-xs font-semibold text-[#134E3A] hover:underline cursor-pointer"
                >
                  Lihat Semua ({outgoingHistory.length})
                </button>
              )}
            </div>

            {outgoingHistory.length === 0 ? (
              <div className="rounded-xl bg-[#F5F7F6] px-4 py-6 text-center text-xs sm:text-sm text-neutral-600">
                Belum ada catatan stok keluar. Klik tombol{' '}
                <strong className="font-semibold text-neutral-800">Stok Keluar</strong>{' '}
                untuk mencatat pengeluaran barang.
              </div>
            ) : (
              <div className="divide-y divide-neutral-100">
                {outgoingHistory.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-neutral-900 truncate">
                        {item.productName}{' '}
                        <span className="font-mono text-xs font-normal text-neutral-500">
                          ({item.productCode})
                        </span>
                      </p>
                      <p className="text-xs text-neutral-600 mt-0.5">
                        {formatDateTimeId(item.createdAt, item.movementDate)} ·{' '}
                        {item.reason}
                      </p>
                    </div>

                    <div className="flex items-center sm:justify-end gap-4 shrink-0 text-xs">
                      <span className="font-mono tabular-nums text-neutral-600">
                        {item.previousStock} →{' '}
                        <strong className="text-neutral-900">{item.newStock}</strong> unit
                      </span>
                      <span className="font-mono tabular-nums font-bold text-red-700">
                        -{item.quantity} unit
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      ) : (
        /* Tab Riwayat Stok Keluar / Semua Riwayat Stok */
        <div className="space-y-4">
          <section className="rounded-2xl bg-white border border-neutral-200 p-4 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              {activeTab === 'riwayat' ? (
                <div
                  role="tablist"
                  aria-label="Filter riwayat pergerakan stok"
                  className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F5F7F6] rounded-xl"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={historyFilter === 'semua'}
                    onClick={() => setHistoryFilter('semua')}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
                      historyFilter === 'semua'
                        ? 'bg-white text-[#134E3A] font-semibold shadow-xs'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    Semua ({historySummary.total})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={historyFilter === 'masuk'}
                    onClick={() => setHistoryFilter('masuk')}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
                      historyFilter === 'masuk'
                        ? 'bg-white text-[#134E3A] font-semibold shadow-xs'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    Stok Masuk ({historySummary.incomingCount})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={historyFilter === 'keluar'}
                    onClick={() => setHistoryFilter('keluar')}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
                      historyFilter === 'keluar'
                        ? 'bg-white text-[#134E3A] font-semibold shadow-xs'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    Stok Keluar ({historySummary.outgoingCount})
                  </button>
                </div>
              ) : (
                <div>
                  <h3 className="font-display text-base font-bold text-neutral-900">
                    Riwayat Stok Keluar ({historySummary.outgoingCount})
                  </h3>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Seluruh catatan barang keluar dari formulir manual maupun penjualan kasir.
                  </p>
                </div>
              )}

              <div className="relative w-full lg:w-72">
                <Search
                  className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Cari produk atau keterangan..."
                  aria-label="Cari riwayat stok"
                  className="w-full min-h-[42px] pl-10 pr-9 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                />
                {historySearch && (
                  <button
                    type="button"
                    onClick={() => setHistorySearch('')}
                    aria-label="Hapus pencarian riwayat"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </section>

          {filteredHistory.length === 0 ? (
            <section className="rounded-2xl bg-white border border-neutral-200 p-8 sm:p-10 text-center space-y-3">
              <History className="w-10 h-10 text-[#134E3A] mx-auto" />
              <h3 className="font-display text-lg font-bold text-neutral-900">
                {activeTab === 'riwayat-keluar'
                  ? 'Belum ada riwayat stok keluar'
                  : 'Belum ada riwayat pergerakan stok'}
              </h3>
              <p className="text-sm text-neutral-600 max-w-md mx-auto">
                {activeTab === 'riwayat-keluar'
                  ? 'Klik tombol Stok Keluar untuk mencatat pengeluaran barang beserta tanggal dan alasannya.'
                  : 'Setiap penambahan maupun pengurangan barang akan tercatat otomatis di sini secara permanen.'}
              </p>
              <button
                type="button"
                onClick={() =>
                  activeTab === 'riwayat-keluar'
                    ? openOutgoingModal()
                    : openRestockModal()
                }
                disabled={products.length === 0}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                {activeTab === 'riwayat-keluar' ? (
                  <>
                    <Minus className="w-4 h-4 text-[#E5C16C]" />
                    <span>Catat Stok Keluar</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 text-[#E5C16C]" />
                    <span>Catat Stok Masuk Pertama</span>
                  </>
                )}
              </button>
            </section>
          ) : (
            <>
              {/* Tabel Riwayat Desktop */}
              <section className="hidden md:block rounded-2xl bg-white border border-neutral-200 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#F5F7F6] border-b border-neutral-200 text-xs font-semibold text-neutral-600">
                        <th className="py-3.5 px-4 whitespace-nowrap">Tanggal</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Jenis</th>
                        <th className="py-3.5 px-4">Produk</th>
                        <th className="py-3.5 px-4 text-right whitespace-nowrap">
                          Jumlah
                        </th>
                        <th className="py-3.5 px-4 text-right whitespace-nowrap">
                          Stok Sebelum → Sesudah
                        </th>
                        <th className="py-3.5 px-4">Keterangan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 text-sm">
                      {filteredHistory.map((item) => {
                        const isIncoming = item.type === 'masuk';
                        return (
                          <tr
                            key={item.id}
                            className="hover:bg-[#F5F7F6]/60 transition-colors"
                          >
                            <td className="py-3.5 px-4 text-xs text-neutral-500 whitespace-nowrap tabular-nums">
                              {formatDateTimeId(item.createdAt, item.movementDate)}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              {isIncoming ? (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#134E3A]">
                                  <ArrowDownLeft className="w-4 h-4 shrink-0" />
                                  <span>Stok Masuk</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                                  <ArrowUpRight className="w-4 h-4 shrink-0" />
                                  <span>Stok Keluar</span>
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="font-medium text-neutral-900">
                                {item.productName}
                              </span>
                              <span className="block text-xs font-mono text-neutral-500">
                                {item.productCode}
                              </span>
                            </td>
                            <td
                              className={`py-3.5 px-4 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                                isIncoming ? 'text-[#134E3A]' : 'text-red-700'
                              }`}
                            >
                              {isIncoming ? `+${item.quantity}` : `-${item.quantity}`} unit
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-neutral-700 whitespace-nowrap">
                              {item.previousStock} →{' '}
                              <strong className="font-semibold text-neutral-900">
                                {item.newStock}
                              </strong>{' '}
                              unit
                            </td>
                            <td className="py-3.5 px-4 text-neutral-600 text-xs sm:text-sm">
                              {item.reason}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Kartu Riwayat Mobile */}
              <section className="md:hidden space-y-3" aria-label="Riwayat Stok Mobile">
                {filteredHistory.map((item) => {
                  const isIncoming = item.type === 'masuk';
                  return (
                    <article
                      key={item.id}
                      className="rounded-2xl bg-white border border-neutral-200 p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        {isIncoming ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#134E3A]">
                            <ArrowDownLeft className="w-3.5 h-3.5" />
                            <span>Stok Masuk</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                            <ArrowUpRight className="w-3.5 h-3.5" />
                            <span>Stok Keluar</span>
                          </span>
                        )}
                        <span className="text-xs text-neutral-500 tabular-nums">
                          {formatDateTimeId(item.createdAt, item.movementDate)}
                        </span>
                      </div>

                      <div className="flex items-baseline justify-between gap-3">
                        <div className="min-w-0">
                          <h4 className="font-display text-sm font-bold text-neutral-900 truncate">
                            {item.productName}
                          </h4>
                          <p className="text-xs font-mono text-neutral-500">
                            {item.productCode}
                          </p>
                        </div>
                        <span
                          className={`font-mono tabular-nums text-sm font-bold shrink-0 ${
                            isIncoming ? 'text-[#134E3A]' : 'text-red-700'
                          }`}
                        >
                          {isIncoming ? `+${item.quantity}` : `-${item.quantity}`} unit
                        </span>
                      </div>

                      <div className="pt-2 border-t border-neutral-100 flex items-center justify-between gap-2 text-xs text-neutral-600">
                        <span className="truncate">{item.reason}</span>
                        <span className="font-mono tabular-nums shrink-0 text-neutral-800">
                          {item.previousStock} → {item.newStock}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </section>
            </>
          )}
        </div>
      )}

      {/* Modal Tambah Stok / Stok Masuk */}
      {isRestockModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="restock-modal-title"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setIsRestockModalOpen(false)}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl border border-neutral-200 shadow-xl p-6 space-y-5 max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="restock-modal-title"
                  className="font-display text-lg font-bold text-neutral-900"
                >
                  Catat Stok Masuk
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Jumlah masuk otomatis digabungkan ke stok sebelumnya.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRestockModalOpen(false)}
                aria-label="Tutup dialog stok masuk"
                className="min-w-[36px] min-h-[36px] -mt-1 -mr-1 flex items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-[#F5F7F6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmRestock} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="restock-product-select"
                  className="block text-sm font-medium text-neutral-800 mb-1.5"
                >
                  Pilih Produk
                </label>
                <select
                  id="restock-product-select"
                  value={selectedRestockProductId}
                  onChange={(e) => {
                    setSelectedRestockProductId(e.target.value);
                    if (restockError) setRestockError(null);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.name} (Stok: {p.stock})
                    </option>
                  ))}
                </select>
              </div>

              {selectedRestockProduct && (
                <div className="rounded-xl bg-[#F5F7F6] px-4 py-3 flex items-center justify-between text-sm">
                  <span className="text-neutral-600">Stok sebelumnya</span>
                  <span className="font-mono font-semibold tabular-nums text-neutral-900">
                    {selectedRestockProduct.stock} unit
                  </span>
                </div>
              )}

              <div>
                <label
                  htmlFor="restock-qty"
                  className="block text-sm font-medium text-neutral-800 mb-1.5"
                >
                  Jumlah Stok Masuk (unit)
                </label>
                <input
                  id="restock-qty"
                  type="number"
                  min={1}
                  step={1}
                  inputMode="numeric"
                  value={restockQtyText}
                  onChange={(e) => {
                    setRestockQtyText(e.target.value);
                    if (restockError) setRestockError(null);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-sm font-mono tabular-nums text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                />
                {restockError && (
                  <p className="text-xs text-red-600 mt-1">{restockError}</p>
                )}

                <div className="flex items-center gap-2 mt-2.5">
                  {[5, 10, 20, 50].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setRestockQtyText(String(preset));
                        setRestockError(null);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#F5F7F6] hover:bg-neutral-200/70 text-xs font-medium text-[#134E3A] tabular-nums cursor-pointer"
                    >
                      +{preset}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="restock-reason"
                  className="block text-sm font-medium text-neutral-800 mb-1.5"
                >
                  Keterangan (opsional)
                </label>
                <input
                  id="restock-reason"
                  type="text"
                  value={restockReason}
                  onChange={(e) => setRestockReason(e.target.value)}
                  placeholder="Contoh: Restok dari supplier"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                />
              </div>

              {selectedRestockProduct && isValidRestockQty && (
                <div className="space-y-3">
                  <div className="rounded-xl border border-[#134E3A]/20 bg-[#ECFDF5]/60 px-4 py-3 space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-700">Perhitungan stok baru</span>
                      <span className="font-mono font-semibold tabular-nums text-neutral-900">
                        {selectedRestockProduct.stock} + {parsedRestockQty} ={' '}
                        {selectedRestockProduct.stock + parsedRestockQty} unit
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-700">Status otomatis</span>
                      <span className="font-semibold text-[#134E3A]">
                        {getStockStatusLabel(
                          getStockStatus(
                            selectedRestockProduct.stock + parsedRestockQty,
                            minThreshold
                          )
                        )}
                      </span>
                    </div>
                  </div>

                  {selectedRestockProduct.buyPrice > 0 && (
                    <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FBF6EA] border border-[#C89B3C]/40 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={recordRestockAsExpense}
                        onChange={(e) =>
                          setRecordRestockAsExpense(e.target.checked)
                        }
                        className="w-4 h-4 mt-0.5 accent-[#134E3A] cursor-pointer shrink-0"
                      />
                      <span className="text-neutral-800 leading-relaxed">
                        Catat juga di <strong>Keuangan &rarr; Pengeluaran</strong>{' '}
                        ({formatRupiah(parsedRestockQty * selectedRestockProduct.buyPrice)})
                      </span>
                    </label>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setIsRestockModalOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-sm font-medium text-neutral-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-sm font-semibold cursor-pointer"
                >
                  Simpan Stok Masuk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Formulir Stok Keluar */}
      {isOutgoingModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="outgoing-modal-title"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={handleCloseOutgoingModal}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl border border-neutral-200 shadow-xl p-6 space-y-5 max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="outgoing-modal-title"
                  className="font-display text-lg font-bold text-neutral-900"
                >
                  Formulir Stok Keluar
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Catat pengeluaran barang dan kurangi stok produk secara otomatis.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseOutgoingModal}
                aria-label="Tutup formulir stok keluar"
                className="min-w-[36px] min-h-[36px] -mt-1 -mr-1 flex items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-[#F5F7F6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {outgoingError && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 flex items-start gap-2.5 text-xs sm:text-sm text-red-800"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{outgoingError}</span>
              </div>
            )}

            <form onSubmit={handleConfirmOutgoing} noValidate className="space-y-4">
              {/* Pilihan Produk */}
              <div>
                <label
                  htmlFor="outgoing-product-select"
                  className="block text-sm font-medium text-neutral-800 mb-1.5"
                >
                  Pilih Produk
                </label>
                <select
                  id="outgoing-product-select"
                  value={selectedOutgoingProductId}
                  onChange={(e) => {
                    setSelectedOutgoingProductId(e.target.value);
                    if (outgoingError) setOutgoingError(null);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.name} ({p.stock <= 0 ? 'HABIS' : `Stok: ${p.stock}`})
                    </option>
                  ))}
                </select>
              </div>

              {/* Nama Produk & Stok Saat Ini */}
              {selectedOutgoingProduct && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-[#F5F7F6] border border-neutral-200 p-3.5 text-sm">
                  <div>
                    <span className="text-xs text-neutral-500 block">
                      Nama Produk
                    </span>
                    <span className="font-semibold text-neutral-900 mt-0.5 block">
                      {selectedOutgoingProduct.name}
                    </span>
                  </div>
                  <div className="sm:text-right">
                    <span className="text-xs text-neutral-500 block">
                      Stok Saat Ini
                    </span>
                    <span
                      className={`font-mono font-bold tabular-nums mt-0.5 block ${
                        selectedOutgoingProduct.stock <= 0
                          ? 'text-red-700'
                          : 'text-[#134E3A]'
                      }`}
                    >
                      {selectedOutgoingProduct.stock} unit
                      {selectedOutgoingProduct.stock <= 0 ? ' (HABIS)' : ''}
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Jumlah Stok Keluar */}
                <div>
                  <label
                    htmlFor="outgoing-qty"
                    className="block text-sm font-medium text-neutral-800 mb-1.5"
                  >
                    Jumlah Stok Keluar (unit)
                  </label>
                  <input
                    id="outgoing-qty"
                    type="number"
                    min={1}
                    max={selectedOutgoingProduct?.stock || undefined}
                    step={1}
                    inputMode="numeric"
                    value={outgoingQtyText}
                    onChange={(e) => {
                      setOutgoingQtyText(e.target.value);
                      if (outgoingError) setOutgoingError(null);
                    }}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-sm font-mono tabular-nums text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                  />
                </div>

                {/* Tanggal Stok Keluar */}
                <div>
                  <label
                    htmlFor="outgoing-date"
                    className="block text-sm font-medium text-neutral-800 mb-1.5"
                  >
                    Tanggal Stok Keluar
                  </label>
                  <input
                    id="outgoing-date"
                    type="date"
                    value={outgoingDate}
                    onChange={(e) => {
                      setOutgoingDate(e.target.value);
                      if (outgoingError) setOutgoingError(null);
                    }}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                  />
                </div>
              </div>

              {/* Keterangan / Alasan Stok Keluar */}
              <div>
                <label
                  htmlFor="outgoing-reason"
                  className="block text-sm font-medium text-neutral-800 mb-1.5"
                >
                  Keterangan / Alasan Stok Keluar
                </label>
                <input
                  id="outgoing-reason"
                  type="text"
                  value={outgoingReason}
                  onChange={(e) => {
                    setOutgoingReason(e.target.value);
                    if (outgoingError) setOutgoingError(null);
                  }}
                  placeholder="Contoh: Barang rusak, kedaluwarsa, atau pemakaian operasional"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                />

                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  {[
                    'Barang rusak',
                    'Kedaluwarsa',
                    'Pemakaian toko',
                    'Retur ke supplier',
                  ].map((presetReason) => (
                    <button
                      key={presetReason}
                      type="button"
                      onClick={() => {
                        setOutgoingReason(presetReason);
                        if (outgoingError) setOutgoingError(null);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#F5F7F6] hover:bg-neutral-200/70 text-xs text-neutral-700 cursor-pointer"
                    >
                      {presetReason}
                    </button>
                  ))}
                </div>
              </div>

              {/* Pratinjau Sisa Stok */}
              {selectedOutgoingProduct &&
                isValidOutgoingQty &&
                selectedOutgoingProduct.stock >= parsedOutgoingQty && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-amber-950">Perhitungan sisa stok</span>
                      <span className="font-mono font-semibold tabular-nums text-amber-950">
                        {selectedOutgoingProduct.stock} - {parsedOutgoingQty} ={' '}
                        {selectedOutgoingProduct.stock - parsedOutgoingQty} unit
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-amber-950">Status setelah dikeluarkan</span>
                      <span className="font-semibold text-amber-900">
                        {getStockStatusLabel(
                          getStockStatus(
                            selectedOutgoingProduct.stock - parsedOutgoingQty,
                            minThreshold
                          )
                        )}
                      </span>
                    </div>
                  </div>
                )}

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={handleCloseOutgoingModal}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-sm font-medium text-neutral-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-sm font-semibold cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
