import React, { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { formatRupiah } from '../config/appConfig';
import { useAuth } from '../contexts/AuthContext';
import { getCategoryNamesForStore } from '../services/categoryService';
import {
  DEFAULT_PRODUCT_CATEGORIES,
  loadMinStockThreshold,
} from '../services/productService';
import { Product, ProductFormInput } from '../types/product';

interface ProductFormModalProps {
  isOpen: boolean;
  editingProduct: Product | null;
  existingProducts: Product[];
  onClose: () => void;
  onSubmit: (input: ProductFormInput) => void;
}

interface FormErrors {
  code?: string;
  name?: string;
  category?: string;
  buyPrice?: string;
  sellPrice?: string;
  stock?: string;
}

export function ProductFormModal({
  isOpen,
  editingProduct,
  existingProducts,
  onClose,
  onSubmit,
}: ProductFormModalProps) {
  const { user } = useAuth();
  const storeId = user?.storeId || 'toko_utama';
  const [storeCategories, setStoreCategories] = useState<string[]>(() =>
    DEFAULT_PRODUCT_CATEGORIES
  );
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState(DEFAULT_PRODUCT_CATEGORIES[0]);
  const [buyPriceText, setBuyPriceText] = useState('');
  const [sellPriceText, setSellPriceText] = useState('');
  const [stockText, setStockText] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const minThreshold = isOpen ? loadMinStockThreshold() : 5;

  useEffect(() => {
    if (!isOpen) return;

    const liveCategories = getCategoryNamesForStore(storeId);
    const available =
      liveCategories.length > 0 ? liveCategories : DEFAULT_PRODUCT_CATEGORIES;
    setStoreCategories(available);

    if (editingProduct) {
      setCode(editingProduct.code);
      setName(editingProduct.name);
      setCategory(editingProduct.category);
      setBuyPriceText(String(editingProduct.buyPrice));
      setSellPriceText(String(editingProduct.sellPrice));
      setStockText(String(editingProduct.stock));
    } else {
      const nextNum = existingProducts.length + 1;
      const suggestedCode = `PRD-${String(nextNum).padStart(3, '0')}`;
      const isCodeTaken = existingProducts.some(
        (item) => item.code.toUpperCase() === suggestedCode
      );
      setCode(isCodeTaken ? '' : suggestedCode);
      setName('');
      setCategory(available[0]);
      setBuyPriceText('');
      setSellPriceText('');
      setStockText('10');
    }
    setErrors({});
  }, [isOpen, editingProduct, existingProducts, storeId]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const parsedBuyPrice = Number(buyPriceText);
  const parsedSellPrice = Number(sellPriceText);
  const parsedStock = Number(stockText);

  const hasValidNumbers =
    buyPriceText.trim() !== '' &&
    sellPriceText.trim() !== '' &&
    !Number.isNaN(parsedBuyPrice) &&
    !Number.isNaN(parsedSellPrice);

  const marginPerUnit = hasValidNumbers ? parsedSellPrice - parsedBuyPrice : 0;

  const categories = Array.from(
    new Set([
      ...storeCategories,
      ...(editingProduct ? [editingProduct.category] : []),
    ])
  );

  const validateAndSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const nextErrors: FormErrors = {};
    const normalizedCode = code.trim().toUpperCase();
    const trimmedName = name.trim();

    if (!normalizedCode) {
      nextErrors.code = 'Kode produk wajib diisi.';
    } else {
      const duplicate = existingProducts.some(
        (item) =>
          item.code.toUpperCase() === normalizedCode &&
          item.id !== editingProduct?.id
      );
      if (duplicate) {
        nextErrors.code = `Kode "${normalizedCode}" sudah digunakan produk lain.`;
      }
    }

    if (!trimmedName) {
      nextErrors.name = 'Nama produk wajib diisi.';
    }

    if (!category.trim()) {
      nextErrors.category = 'Kategori wajib dipilih.';
    }

    if (
      buyPriceText.trim() === '' ||
      Number.isNaN(parsedBuyPrice) ||
      parsedBuyPrice < 0
    ) {
      nextErrors.buyPrice = 'Masukkan harga beli yang valid (minimal Rp 0).';
    }

    if (
      sellPriceText.trim() === '' ||
      Number.isNaN(parsedSellPrice) ||
      parsedSellPrice <= 0
    ) {
      nextErrors.sellPrice = 'Masukkan harga jual lebih dari Rp 0.';
    }

    if (
      stockText.trim() === '' ||
      Number.isNaN(parsedStock) ||
      parsedStock < 0 ||
      !Number.isInteger(parsedStock)
    ) {
      nextErrors.stock = 'Masukkan jumlah stok berupa angka bulat (minimal 0).';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSubmit({
      code: normalizedCode,
      name: trimmedName,
      category: category.trim(),
      buyPrice: parsedBuyPrice,
      sellPrice: parsedSellPrice,
      stock: parsedStock,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-form-title"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl border border-neutral-200 shadow-xl max-h-[92vh] flex flex-col">
        {/* Header Modal */}
        <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between gap-4">
          <div>
            <h2
              id="product-form-title"
              className="font-display text-lg font-bold text-neutral-900"
            >
              {editingProduct ? 'Edit Data Produk' : 'Tambah Produk Baru'}
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Lengkapi rincian produk dengan harga dalam Rupiah (IDR).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup formulir produk"
            className="min-w-[40px] min-h-[40px] -mr-1.5 flex items-center justify-center rounded-xl text-neutral-500 hover:text-neutral-900 hover:bg-[#F5F7F6] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={validateAndSubmit}
          noValidate
          className="overflow-y-auto p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Kode Produk */}
            <div>
              <label
                htmlFor="product-code"
                className="block text-sm font-medium text-neutral-800 mb-1.5"
              >
                Kode Produk
              </label>
              <input
                id="product-code"
                type="text"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  if (errors.code) setErrors((prev) => ({ ...prev, code: undefined }));
                }}
                placeholder="Contoh: PRD-006"
                className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-mono uppercase bg-white text-neutral-900 focus:outline-none focus:ring-2 transition-colors ${
                  errors.code
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                    : 'border-neutral-300 focus:border-[#134E3A] focus:ring-[#134E3A]/15'
                }`}
              />
              {errors.code && (
                <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.code}</span>
                </p>
              )}
            </div>

            {/* Kategori */}
            <div>
              <label
                htmlFor="product-category"
                className="block text-sm font-medium text-neutral-800 mb-1.5"
              >
                Kategori
              </label>
              <select
                id="product-category"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  if (errors.category)
                    setErrors((prev) => ({ ...prev, category: undefined }));
                }}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-neutral-900 text-sm focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15 transition-colors"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="text-xs text-red-600 mt-1">{errors.category}</p>
              )}
            </div>
          </div>

          {/* Nama Produk */}
          <div>
            <label
              htmlFor="product-name"
              className="block text-sm font-medium text-neutral-800 mb-1.5"
            >
              Nama Produk
            </label>
            <input
              id="product-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder="Contoh: Es Kopi Susu Literan"
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border text-sm bg-white text-neutral-900 focus:outline-none focus:ring-2 transition-colors ${
                errors.name
                  ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                  : 'border-neutral-300 focus:border-[#134E3A] focus:ring-[#134E3A]/15'
              }`}
            />
            {errors.name && (
              <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errors.name}</span>
              </p>
            )}
          </div>

          {/* Harga Beli & Harga Jual */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="product-buy-price"
                className="block text-sm font-medium text-neutral-800 mb-1.5"
              >
                Harga Beli (Rp)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-neutral-500 pointer-events-none">
                  Rp
                </span>
                <input
                  id="product-buy-price"
                  type="number"
                  min={0}
                  step={100}
                  inputMode="numeric"
                  value={buyPriceText}
                  onChange={(e) => {
                    setBuyPriceText(e.target.value);
                    if (errors.buyPrice)
                      setErrors((prev) => ({ ...prev, buyPrice: undefined }));
                  }}
                  placeholder="0"
                  className={`w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl border text-sm tabular-nums bg-white text-neutral-900 focus:outline-none focus:ring-2 transition-colors ${
                    errors.buyPrice
                      ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                      : 'border-neutral-300 focus:border-[#134E3A] focus:ring-[#134E3A]/15'
                  }`}
                />
              </div>
              {errors.buyPrice && (
                <p className="text-xs text-red-600 mt-1">{errors.buyPrice}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="product-sell-price"
                className="block text-sm font-medium text-neutral-800 mb-1.5"
              >
                Harga Jual (Rp)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-neutral-500 pointer-events-none">
                  Rp
                </span>
                <input
                  id="product-sell-price"
                  type="number"
                  min={0}
                  step={100}
                  inputMode="numeric"
                  value={sellPriceText}
                  onChange={(e) => {
                    setSellPriceText(e.target.value);
                    if (errors.sellPrice)
                      setErrors((prev) => ({ ...prev, sellPrice: undefined }));
                  }}
                  placeholder="0"
                  className={`w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl border text-sm tabular-nums bg-white text-neutral-900 focus:outline-none focus:ring-2 transition-colors ${
                    errors.sellPrice
                      ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                      : 'border-neutral-300 focus:border-[#134E3A] focus:ring-[#134E3A]/15'
                  }`}
                />
              </div>
              {errors.sellPrice && (
                <p className="text-xs text-red-600 mt-1">{errors.sellPrice}</p>
              )}
            </div>
          </div>

          {hasValidNumbers && (
            <div className="rounded-xl bg-[#F5F7F6] px-3.5 py-2.5 flex items-center justify-between text-xs">
              <span className="text-neutral-600">Selisih Harga Jual - Beli</span>
              <span
                className={`font-semibold tabular-nums ${
                  marginPerUnit >= 0 ? 'text-[#134E3A]' : 'text-red-700'
                }`}
              >
                {formatRupiah(marginPerUnit)}
              </span>
            </div>
          )}

          {/* Jumlah Stok */}
          <div>
            <label
              htmlFor="product-stock"
              className="block text-sm font-medium text-neutral-800 mb-1.5"
            >
              Jumlah Stok
            </label>
            <input
              id="product-stock"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              value={stockText}
              onChange={(e) => {
                setStockText(e.target.value);
                if (errors.stock)
                  setErrors((prev) => ({ ...prev, stock: undefined }));
              }}
              placeholder="0"
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border text-sm tabular-nums bg-white text-neutral-900 focus:outline-none focus:ring-2 transition-colors ${
                errors.stock
                  ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                  : 'border-neutral-300 focus:border-[#134E3A] focus:ring-[#134E3A]/15'
              }`}
            />
            {errors.stock ? (
              <p className="text-xs text-red-600 mt-1">{errors.stock}</p>
            ) : (
              stockText.trim() !== '' &&
              !Number.isNaN(parsedStock) &&
              parsedStock <= minThreshold && (
                <p
                  className={`text-xs mt-1 ${
                    parsedStock === 0 ? 'text-red-700 font-medium' : 'text-amber-700'
                  }`}
                >
                  Catatan: Stok {parsedStock === 0 ? 'HABIS (tidak dapat diproses dalam transaksi)' : 'hampir habis'} (batas peringatan ≤ {minThreshold} unit).
                </p>
              )
            )}
          </div>

          {/* Tombol Aksi */}
          <div className="pt-3 border-t border-neutral-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-sm font-medium text-neutral-700 transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {editingProduct ? 'Simpan Perubahan' : 'Simpan Produk'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
