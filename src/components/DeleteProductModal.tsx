import React, { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { Product } from '../types/product';

interface DeleteProductModalProps {
  product: Product | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteProductModal({
  product,
  onCancel,
  onConfirm,
}: DeleteProductModalProps) {
  useEffect(() => {
    if (!product) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [product, onCancel]);

  if (!product) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-product-title"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={onCancel}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-neutral-200 shadow-xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 text-red-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="delete-product-title"
                className="font-display text-lg font-bold text-neutral-900"
              >
                Hapus Produk?
              </h2>
              <p className="text-sm text-neutral-600 mt-1 leading-relaxed">
                Anda akan menghapus item berikut dari daftar produk KASIRKU:
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Tutup konfirmasi hapus"
            className="min-w-[36px] min-h-[36px] -mt-1 -mr-1 flex items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-[#F5F7F6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-xl bg-[#F5F7F6] border border-neutral-200 px-4 py-3 text-sm">
          <p className="font-semibold text-neutral-900">{product.name}</p>
          <p className="text-xs text-neutral-600 mt-0.5 font-mono">
            {product.code} · {product.category}
          </p>
        </div>

        <p className="text-xs text-neutral-500">
          Tindakan ini tidak dapat dibatalkan setelah dikonfirmasi.
        </p>

        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-sm font-medium text-neutral-700 transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Ya, Hapus Produk
          </button>
        </div>
      </div>
    </div>
  );
}
