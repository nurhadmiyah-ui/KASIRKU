import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertOctagon,
  AlertTriangle,
  History,
  Minus,
  Plus,
  Receipt,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { formatRupiah } from '../config/appConfig';
import {
  CATEGORIES_UPDATED_EVENT,
  getCategoryNamesForStore,
} from '../services/categoryService';
import {
  filterProducts,
  getStockStatus,
  loadMinStockThreshold,
  loadProducts,
} from '../services/productService';
import { processSaleTransaction } from '../services/transactionService';
import { AuthUser } from '../types/auth';
import { Product } from '../types/product';
import {
  PaymentMethod,
  SaleCartItem,
  SaleTransaction,
} from '../types/transaction';
import { ReceiptModal } from './ReceiptModal';

interface CashierPageProps {
  user: AuthUser;
  onOpenHistory?: () => void;
}

function createClientRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function CashierPage({ user, onOpenHistory }: CashierPageProps) {
  const [products, setProducts] = useState<Product[]>(() => loadProducts());
  const [storeCategoryNames, setStoreCategoryNames] = useState<string[]>(() =>
    getCategoryNamesForStore(user.storeId)
  );
  const [minThreshold] = useState<number>(() => loadMinStockThreshold());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [cart, setCart] = useState<SaleCartItem[]>([]);
  const [discountText, setDiscountText] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Tunai');
  const [paidText, setPaidText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receiptTransaction, setReceiptTransaction] =
    useState<SaleTransaction | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Kunci sinkron & ID permintaan unik agar stok tidak berkurang dua kali jika tombol ditekan berulang
  const processingLockRef = useRef(false);
  const clientRequestIdRef = useRef<string>(createClientRequestId());

  useEffect(() => {
    const syncCategories = () => {
      setStoreCategoryNames(getCategoryNamesForStore(user.storeId));
      setProducts(loadProducts());
    };
    syncCategories();
    window.addEventListener(CATEGORIES_UPDATED_EVENT, syncCategories);
    return () =>
      window.removeEventListener(CATEGORIES_UPDATED_EVENT, syncCategories);
  }, [user.storeId]);

  const availableCategories = useMemo(() => {
    const unique = new Set<string>(storeCategoryNames);
    products.forEach((p) => {
      if (p.category) unique.add(p.category);
    });
    return ['Semua', ...Array.from(unique)];
  }, [storeCategoryNames, products]);

  const filteredProducts = useMemo(
    () =>
      filterProducts(
        products,
        searchQuery,
        selectedCategory,
        false,
        minThreshold
      ),
    [products, searchQuery, selectedCategory, minThreshold]
  );

  const subtotalAmount = useMemo(
    () => cart.reduce((sum, item) => sum + item.subtotal, 0),
    [cart]
  );

  const rawDiscount = Number(discountText);
  const discountAmount =
    discountText.trim() !== '' && !Number.isNaN(rawDiscount) && rawDiscount >= 0
      ? Math.round(rawDiscount)
      : 0;

  const isDiscountExceedingSubtotal = discountAmount > subtotalAmount;
  const totalAfterDiscount = Math.max(0, subtotalAmount - discountAmount);

  const parsedPaid = Number(paidText);
  const hasPaidInput = paidText.trim() !== '' && !Number.isNaN(parsedPaid);
  const effectivePaidForPreview =
    paymentMethod === 'Tunai'
      ? hasPaidInput
        ? Math.max(0, Math.round(parsedPaid))
        : 0
      : totalAfterDiscount;

  const isPaymentInsufficient =
    cart.length > 0 &&
    paymentMethod === 'Tunai' &&
    hasPaidInput &&
    effectivePaidForPreview < totalAfterDiscount;

  const changeAmount =
    effectivePaidForPreview >= totalAfterDiscount
      ? effectivePaidForPreview - totalAfterDiscount
      : 0;

  const resetCartRequestId = () => {
    clientRequestIdRef.current = createClientRequestId();
  };

  const handleAddToCart = (product: Product) => {
    setErrorMsg(null);

    if (product.stock <= 0) {
      setErrorMsg(
        `Produk "${product.name}" berstatus HABIS dan tidak dapat diproses dalam transaksi.`
      );
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          setErrorMsg(
            `Jumlah "${product.name}" tidak boleh melebihi stok tersedia (${product.stock} unit).`
          );
          return prev;
        }
        const nextQty = existing.quantity + 1;
        resetCartRequestId();
        return prev.map((item) =>
          item.productId === product.id
            ? {
                ...item,
                quantity: nextQty,
                subtotal: nextQty * item.price,
              }
            : item
        );
      }

      resetCartRequestId();
      return [
        ...prev,
        {
          productId: product.id,
          code: product.code,
          name: product.name,
          price: product.sellPrice,
          quantity: 1,
          subtotal: product.sellPrice,
        },
      ];
    });
  };

  const handleSetItemQuantity = (productId: string, nextQty: number) => {
    setErrorMsg(null);
    const product = products.find((p) => p.id === productId);
    const maxStock = product?.stock ?? 0;

    if (!Number.isInteger(nextQty) || nextQty <= 0) {
      setCart((prev) => prev.filter((item) => item.productId !== productId));
      resetCartRequestId();
      return;
    }

    if (nextQty > maxStock) {
      setErrorMsg(
        `Jumlah "${product?.name ?? 'produk'}" tidak boleh melebihi stok tersedia (${maxStock} unit).`
      );
      return;
    }

    resetCartRequestId();
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId
          ? {
              ...item,
              quantity: nextQty,
              subtotal: nextQty * item.price,
            }
          : item
      )
    );
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    const current = cart.find((item) => item.productId === productId);
    if (!current) return;
    handleSetItemQuantity(productId, current.quantity + delta);
  };

  const handleRemoveItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
    setErrorMsg(null);
    resetCartRequestId();
  };

  const handleStartNewTransaction = () => {
    setReceiptTransaction(null);
    setCart([]);
    setDiscountText('');
    setPaidText('');
    setErrorMsg(null);
    setProducts(loadProducts());
    processingLockRef.current = false;
    setIsProcessing(false);
    resetCartRequestId();
  };

  const handleCheckout = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (processingLockRef.current || isProcessing) {
      return;
    }

    setErrorMsg(null);

    if (cart.length === 0) {
      setErrorMsg('Pilih minimal 1 produk sebelum memproses pembayaran.');
      return;
    }

    if (
      discountText.trim() !== '' &&
      (Number.isNaN(rawDiscount) || rawDiscount < 0)
    ) {
      setErrorMsg('Nominal diskon harus berupa angka minimal Rp 0.');
      return;
    }

    if (isDiscountExceedingSubtotal) {
      setErrorMsg('Nominal diskon tidak boleh melebihi subtotal belanja.');
      return;
    }

    const paidAmount =
      paymentMethod === 'Tunai' ? Number(paidText) : totalAfterDiscount;

    if (
      paymentMethod === 'Tunai' &&
      (paidText.trim() === '' || Number.isNaN(paidAmount))
    ) {
      setErrorMsg('Masukkan jumlah uang yang dibayarkan pelanggan.');
      return;
    }

    if (paidAmount < totalAfterDiscount) {
      setErrorMsg(
        `Uang pembayaran kurang (${formatRupiah(paidAmount)} dari total ${formatRupiah(totalAfterDiscount)}). Transaksi tidak dapat diselesaikan.`
      );
      return;
    }

    processingLockRef.current = true;
    setIsProcessing(true);

    try {
      const result = processSaleTransaction({
        cartItems: cart,
        discountAmount,
        paidAmount,
        paymentMethod,
        cashierName: user.displayName,
        clientRequestId: clientRequestIdRef.current,
      });

      if (!result.ok) {
        setErrorMsg(result.error ?? 'Gagal memproses pembayaran.');
        processingLockRef.current = false;
        setIsProcessing(false);
        return;
      }

      if (result.updatedProducts) {
        setProducts(result.updatedProducts);
      } else {
        setProducts(loadProducts());
      }

      setReceiptTransaction(result.transaction ?? null);
      setCart([]);
      setDiscountText('');
      setPaidText('');
      resetCartRequestId();
    } finally {
      processingLockRef.current = false;
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header Halaman Kasir */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-neutral-900">
            Transaksi Penjualan (Kasir)
          </h2>
          <p className="text-sm text-neutral-600 mt-1">
            Pilih produk dari Data Barang, atur jumlah &amp; diskon, lalu proses pembayaran. Stok berkurang otomatis setelah transaksi berhasil.
          </p>
        </div>

        {onOpenHistory && (
          <button
            type="button"
            onClick={onOpenHistory}
            className="self-start sm:self-center min-h-[42px] px-4 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-xs sm:text-sm font-semibold text-neutral-800 inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <History className="w-4 h-4 text-[#134E3A]" />
            <span>Riwayat Penjualan</span>
          </button>
        )}
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 flex items-center justify-between gap-3 text-sm text-red-900"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span className="font-medium">{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            aria-label="Tutup pesan kesalahan"
            className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg hover:bg-red-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Kiri: Pemilihan Produk */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl bg-white border border-neutral-200 p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama atau kode barang..."
                aria-label="Cari produk berdasarkan nama atau kode"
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

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter kategori produk"
              className="w-full sm:w-44 min-h-[42px] px-3 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 focus:outline-none focus:border-[#134E3A]"
            >
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'Semua' ? 'Semua Kategori' : cat}
                </option>
              ))}
            </select>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="rounded-2xl bg-white border border-neutral-200 p-8 text-center text-sm text-neutral-600">
              Tidak ada produk yang cocok dengan pencarian Anda.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredProducts.map((product) => {
                const status = getStockStatus(product.stock, minThreshold);
                const isOut = status === 'habis';
                const inCartQty =
                  cart.find((item) => item.productId === product.id)
                    ?.quantity ?? 0;

                return (
                  <div
                    key={product.id}
                    className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                      isOut
                        ? 'bg-neutral-50 border-red-200/80'
                        : 'bg-white border-neutral-200'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono text-neutral-500">
                          {product.code}
                        </span>
                        {status === 'habis' && (
                          <span className="inline-flex items-center gap-1 font-bold text-red-700">
                            <AlertOctagon className="w-3.5 h-3.5" />
                            <span>HABIS</span>
                          </span>
                        )}
                        {status === 'menipis' && (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-700 tabular-nums">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>Stok: {product.stock}</span>
                          </span>
                        )}
                        {status === 'tersedia' && (
                          <span className="text-[#134E3A] font-medium tabular-nums">
                            Stok: {product.stock}
                          </span>
                        )}
                      </div>

                      <h3 className="font-display text-base font-bold text-neutral-900">
                        {product.name}
                      </h3>
                      <p className="text-xs text-neutral-500">
                        {product.category}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-neutral-100 flex items-center justify-between gap-3">
                      <span className="font-mono tabular-nums font-bold text-[#134E3A] text-sm">
                        {formatRupiah(product.sellPrice)}
                      </span>

                      <button
                        type="button"
                        disabled={isOut}
                        onClick={() => handleAddToCart(product)}
                        className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                          isOut
                            ? 'bg-red-50 text-red-700 border border-red-200 cursor-not-allowed'
                            : 'bg-[#134E3A] hover:bg-[#0E3B2C] text-white cursor-pointer'
                        }`}
                      >
                        {isOut ? (
                          <span>Stok Habis</span>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5 text-[#E5C16C]" />
                            <span>
                              {inCartQty > 0
                                ? `Tambah (${inCartQty})`
                                : 'Pilih'}
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Kanan: Keranjang Belanja, Perhitungan Otomatis & Pembayaran */}
        <aside className="lg:col-span-5 rounded-2xl bg-white border border-neutral-200 p-5 space-y-5 lg:sticky lg:top-20">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-neutral-200">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-[#134E3A]" />
              <h3 className="font-display text-lg font-bold text-neutral-900">
                Keranjang Belanja
              </h3>
            </div>
            <span className="text-xs font-medium text-neutral-500 tabular-nums">
              {cart.reduce((sum, i) => sum + i.quantity, 0)} barang
            </span>
          </div>

          {cart.length === 0 ? (
            <div className="py-8 text-center text-sm text-neutral-500 space-y-1">
              <Receipt className="w-8 h-8 text-neutral-300 mx-auto mb-2" />
              <p className="font-medium text-neutral-700">
                Keranjang masih kosong
              </p>
              <p className="text-xs">
                Pilih satu atau beberapa produk di sebelah kiri untuk mulai transaksi.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-neutral-100 max-h-72 overflow-y-auto pr-1">
              {cart.map((item) => {
                const productStock =
                  products.find((p) => p.id === item.productId)?.stock ?? 0;

                return (
                  <li
                    key={item.productId}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-neutral-900 truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-neutral-500 font-mono tabular-nums mt-0.5">
                        {formatRupiah(item.price)} · Subtotal:{' '}
                        <strong className="text-neutral-900">
                          {formatRupiah(item.subtotal)}
                        </strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleUpdateQty(item.productId, -1)}
                        aria-label={`Kurangi jumlah ${item.name}`}
                        className="w-8 h-8 rounded-lg border border-neutral-200 flex items-center justify-center text-neutral-700 hover:bg-[#F5F7F6] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>

                      <input
                        type="number"
                        min={1}
                        max={productStock}
                        inputMode="numeric"
                        aria-label={`Jumlah ${item.name}`}
                        value={item.quantity}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (!Number.isNaN(val) && e.target.value !== '') {
                            handleSetItemQuantity(
                              item.productId,
                              Math.floor(val)
                            );
                          }
                        }}
                        className="w-11 h-8 text-center text-xs font-mono font-semibold tabular-nums border border-neutral-200 rounded-lg focus:outline-none focus:border-[#134E3A]"
                      />

                      <button
                        type="button"
                        onClick={() => handleUpdateQty(item.productId, 1)}
                        aria-label={`Tambah jumlah ${item.name}`}
                        className="w-8 h-8 rounded-lg border border-neutral-200 flex items-center justify-center text-neutral-700 hover:bg-[#F5F7F6] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.productId)}
                        aria-label={`Hapus ${item.name} dari keranjang`}
                        className="w-8 h-8 rounded-lg text-red-600 hover:bg-red-50 flex items-center justify-center ml-0.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Ringkasan Perhitungan & Pembayaran */}
          <form
            onSubmit={handleCheckout}
            noValidate
            className="space-y-4 pt-3 border-t border-neutral-200"
          >
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between text-neutral-600">
                <span>Subtotal Belanja</span>
                <span className="font-mono tabular-nums font-medium text-neutral-900">
                  {formatRupiah(subtotalAmount)}
                </span>
              </div>

              {/* Kolom Diskon */}
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="sale-discount"
                  className="text-neutral-600 whitespace-nowrap"
                >
                  Diskon (Rp)
                </label>
                <div className="relative w-40">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-neutral-500 pointer-events-none">
                    Rp
                  </span>
                  <input
                    id="sale-discount"
                    type="number"
                    min={0}
                    step={500}
                    inputMode="numeric"
                    value={discountText}
                    onChange={(e) => {
                      setDiscountText(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="0"
                    className="w-full min-h-[38px] pl-9 pr-3 py-1.5 rounded-xl border border-neutral-300 bg-white text-right text-sm font-mono tabular-nums text-neutral-900 focus:outline-none focus:border-[#134E3A]"
                  />
                </div>
              </div>

              {isDiscountExceedingSubtotal && (
                <p className="text-xs text-red-600 text-right">
                  Diskon tidak boleh melebihi subtotal belanja.
                </p>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-neutral-100">
                <span className="text-sm font-semibold text-neutral-800">
                  Total Pembayaran
                </span>
                <span className="font-display text-2xl font-bold text-[#134E3A] tabular-nums">
                  {formatRupiah(totalAfterDiscount)}
                </span>
              </div>
            </div>

            {/* Metode Pembayaran */}
            <div>
              <span className="block text-xs font-medium text-neutral-700 mb-1.5">
                Metode Pembayaran
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(['Tunai', 'QRIS', 'Transfer'] as PaymentMethod[]).map(
                  (method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => {
                        setPaymentMethod(method);
                        setErrorMsg(null);
                      }}
                      className={`min-h-[40px] rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        paymentMethod === method
                          ? 'bg-[#134E3A] text-white border-[#134E3A]'
                          : 'bg-white text-neutral-700 border-neutral-300 hover:bg-[#F5F7F6]'
                      }`}
                    >
                      {method}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Pembayaran Tunai & Kembalian */}
            {paymentMethod === 'Tunai' ? (
              <div className="space-y-2">
                <label
                  htmlFor="cash-paid"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Jumlah Uang Dibayarkan (Rp)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-neutral-500 pointer-events-none">
                    Rp
                  </span>
                  <input
                    id="cash-paid"
                    type="number"
                    min={0}
                    step={500}
                    inputMode="numeric"
                    value={paidText}
                    onChange={(e) => {
                      setPaidText(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="0"
                    className={`w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border bg-white text-sm font-mono tabular-nums text-neutral-900 focus:outline-none focus:ring-2 ${
                      isPaymentInsufficient
                        ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                        : 'border-neutral-300 focus:border-[#134E3A] focus:ring-[#134E3A]/15'
                    }`}
                  />
                </div>

                {totalAfterDiscount > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setPaidText(String(totalAfterDiscount));
                        setErrorMsg(null);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#F5F7F6] hover:bg-neutral-200/70 text-xs font-medium text-[#134E3A] cursor-pointer"
                    >
                      Uang Pas
                    </button>
                    {[20000, 50000, 100000].map((nominal) => (
                      <button
                        key={nominal}
                        type="button"
                        onClick={() => {
                          setPaidText(String(nominal));
                          setErrorMsg(null);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#F5F7F6] hover:bg-neutral-200/70 text-xs font-medium text-neutral-700 tabular-nums cursor-pointer"
                      >
                        {formatRupiah(nominal)}
                      </button>
                    ))}
                  </div>
                )}

                {isPaymentInsufficient && (
                  <p className="text-xs font-medium text-red-700 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Uang pembayaran kurang {formatRupiah(totalAfterDiscount - effectivePaidForPreview)}.
                    </span>
                  </p>
                )}

                <div className="rounded-xl bg-[#F5F7F6] px-3.5 py-2.5 flex items-center justify-between text-xs">
                  <span className="text-neutral-600">Uang Kembalian</span>
                  <span className="font-mono font-bold tabular-nums text-neutral-900">
                    {formatRupiah(changeAmount)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-[#F5F7F6] px-3.5 py-3 flex items-center justify-between text-xs">
                <span className="text-neutral-600">
                  Pembayaran {paymentMethod} (nominal pas)
                </span>
                <span className="font-mono font-bold tabular-nums text-[#134E3A]">
                  {formatRupiah(totalAfterDiscount)}
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={
                cart.length === 0 ||
                isProcessing ||
                isDiscountExceedingSubtotal ||
                isPaymentInsufficient
              }
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              {isProcessing ? 'Memproses Pembayaran...' : 'Proses Pembayaran'}
            </button>
          </form>
        </aside>
      </div>

      {/* Modal Struk Pembelian */}
      <ReceiptModal
        transaction={receiptTransaction}
        onClose={handleStartNewTransaction}
        primaryActionLabel="Lewati"
        isPostSale
      />
    </div>
  );
}
