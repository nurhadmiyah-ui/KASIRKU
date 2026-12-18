import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Package,
  Pencil,
  Plus,
  Search,
  Tags,
  Trash2,
  X,
} from 'lucide-react';
import { formatRupiah } from '../config/appConfig';
import { useAuth } from '../contexts/AuthContext';
import {
  CATEGORIES_UPDATED_EVENT,
  getCategoryNamesForStore,
} from '../services/categoryService';
import {
  createProductRecord,
  deleteProductRecord,
  filterProducts,
  getStockStatus,
  loadMinStockThreshold,
  loadProducts,
  summarizeProducts,
  updateProductRecord,
} from '../services/productService';
import { Product, ProductFormInput } from '../types/product';
import { DeleteProductModal } from './DeleteProductModal';
import { ProductFormModal } from './ProductFormModal';

interface ProductsPageProps {
  onOpenCategories?: () => void;
}

export function ProductsPage({ onOpenCategories }: ProductsPageProps = {}) {
  const { user } = useAuth();
  const storeId = user?.storeId || 'toko_utama';
  const [products, setProducts] = useState<Product[]>(() => loadProducts());
  const [storeCategoryNames, setStoreCategoryNames] = useState<string[]>(() =>
    getCategoryNamesForStore(storeId)
  );
  const [minThreshold] = useState<number>(() => loadMinStockThreshold());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const summary = useMemo(
    () => summarizeProducts(products, minThreshold),
    [products, minThreshold]
  );

  useEffect(() => {
    const syncStoreCategories = () => {
      setStoreCategoryNames(getCategoryNamesForStore(storeId));
      setProducts(loadProducts());
    };
    syncStoreCategories();
    window.addEventListener(CATEGORIES_UPDATED_EVENT, syncStoreCategories);
    return () =>
      window.removeEventListener(CATEGORIES_UPDATED_EVENT, syncStoreCategories);
  }, [storeId]);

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
        onlyLowStock,
        minThreshold
      ),
    [products, searchQuery, selectedCategory, onlyLowStock, minThreshold]
  );

  const warningProducts = useMemo(
    () => products.filter((item) => item.stock <= minThreshold),
    [products, minThreshold]
  );

  const showFeedback = (message: string) => {
    setFeedbackMessage(message);
  };

  const handleOpenAdd = () => {
    setEditingProduct(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (product: Product) => {
    setEditingProduct(product);
    setIsFormOpen(true);
  };

  const handleSubmitForm = (input: ProductFormInput) => {
    if (editingProduct) {
      const next = updateProductRecord(products, editingProduct.id, input);
      setProducts(next);
      showFeedback(`Produk "${input.name}" berhasil diperbarui.`);
    } else {
      const next = createProductRecord(products, input);
      setProducts(next);
      showFeedback(`Produk "${input.name}" berhasil ditambahkan.`);
    }
    setIsFormOpen(false);
    setEditingProduct(null);
  };

  const handleConfirmDelete = () => {
    if (!deletingProduct) return;
    const deletedName = deletingProduct.name;
    const next = deleteProductRecord(products, deletingProduct.id);
    setProducts(next);
    setDeletingProduct(null);
    showFeedback(`Produk "${deletedName}" berhasil dihapus.`);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('Semua');
    setOnlyLowStock(false);
  };

  const hasActiveFilter =
    searchQuery.trim() !== '' || selectedCategory !== 'Semua' || onlyLowStock;

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header Halaman Produk */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-neutral-900">
            Daftar Produk
          </h2>
          <p className="text-sm text-neutral-600 mt-1">
            Kelola kode barang, kategori, harga beli &amp; jual (IDR), serta jumlah stok usaha Anda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onOpenCategories && (
            <button
              type="button"
              onClick={onOpenCategories}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-neutral-800 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Tags className="w-4 h-4 text-[#134E3A]" />
              <span>Kelola Kategori</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenAdd}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] active:scale-[0.99] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#E5C16C]" />
            <span>Tambah Produk</span>
          </button>
        </div>
      </section>

      {/* Ringkasan Jumlah Produk & Total Stok */}
      <section
        aria-label="Ringkasan Produk"
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        <div className="rounded-2xl bg-white border border-neutral-200 p-5">
          <p className="text-xs font-medium text-neutral-500">Jumlah Produk</p>
          <p className="font-display text-2xl font-bold text-[#134E3A] mt-1 tabular-nums">
            {summary.totalProducts}
          </p>
          <p className="text-xs text-neutral-600 mt-1">
            Jenis barang terdaftar
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-neutral-200 p-5">
          <p className="text-xs font-medium text-neutral-500">Total Stok</p>
          <p className="font-display text-2xl font-bold text-neutral-900 mt-1 tabular-nums">
            {summary.totalStock}
          </p>
          <p className="text-xs text-neutral-600 mt-1">
            Total unit seluruh produk
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-neutral-200 p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-neutral-500">
              Stok Menipis / Habis
            </p>
            <p
              className={`font-display text-2xl font-bold mt-1 tabular-nums ${
                summary.warningCount > 0 ? 'text-amber-700' : 'text-[#134E3A]'
              }`}
            >
              {summary.warningCount}
            </p>
            <p className="text-xs text-neutral-600 mt-1">
              {summary.warningCount > 0
                ? `Batas peringatan ≤ ${minThreshold} unit`
                : 'Semua stok dalam kondisi aman'}
            </p>
          </div>
          {summary.warningCount > 0 && (
            <button
              type="button"
              onClick={() => setOnlyLowStock((prev) => !prev)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                onlyLowStock
                  ? 'bg-[#134E3A] text-white'
                  : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
              }`}
            >
              {onlyLowStock ? 'Tampilkan Semua' : 'Filter Menipis'}
            </button>
          )}
        </div>
      </section>

      {/* Peringatan Stok Hampir Habis */}
      {summary.warningCount > 0 && (
        <section
          role="status"
          aria-label="Peringatan stok hampir habis"
          className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-sm text-amber-950">
              <p className="font-semibold">
                Peringatan Stok: {summary.warningCount} produk perlu segera diisi ulang
              </p>
              <p className="text-xs sm:text-sm text-amber-800 mt-0.5">
                {warningProducts
                  .slice(0, 3)
                  .map((p) => `${p.name} (${p.stock} unit)`)
                  .join(' · ')}
                {warningProducts.length > 3
                  ? ` · dan ${warningProducts.length - 3} produk lainnya`
                  : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOnlyLowStock((prev) => !prev)}
            className="self-start sm:self-center min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white border border-amber-300 hover:bg-amber-100/70 text-xs font-semibold text-amber-900 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            {onlyLowStock ? 'Lihat Semua Produk' : 'Lihat Produk Menipis'}
          </button>
        </section>
      )}

      {/* Notifikasi Aksi Berhasil */}
      {feedbackMessage && (
        <div
          role="status"
          className="rounded-xl bg-[#ECFDF5] border border-[#134E3A]/20 px-4 py-3 flex items-center justify-between gap-3 text-sm text-[#134E3A]"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="font-medium">{feedbackMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackMessage(null)}
            aria-label="Tutup notifikasi"
            className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg hover:bg-[#134E3A]/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Pencarian & Filter Kategori */}
      <section className="rounded-2xl bg-white border border-neutral-200 p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          {/* Pencarian Nama atau Kode */}
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama produk atau kode (contoh: PRD-001)..."
              aria-label="Cari produk berdasarkan nama atau kode"
              className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus kata pencarian"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Filter Kategori */}
          <div className="w-full md:w-56 shrink-0">
            <label htmlFor="filter-category" className="sr-only">
              Filter berdasarkan kategori
            </label>
            <select
              id="filter-category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15 transition-colors cursor-pointer"
            >
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'Semua' ? 'Semua Kategori' : cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500">
          <span className="tabular-nums">
            Menampilkan <strong className="font-semibold text-neutral-800">{filteredProducts.length}</strong> dari{' '}
            <strong className="font-semibold text-neutral-800">{products.length}</strong> produk
            {onlyLowStock ? ' · Hanya stok menipis/habis' : ''}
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

      {/* Daftar Produk (Kosong / Tabel Desktop / Kartu Mobile) */}
      {filteredProducts.length === 0 ? (
        <section className="rounded-2xl bg-white border border-neutral-200 p-8 sm:p-12 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#F5F7F6] border border-neutral-200 text-[#134E3A] flex items-center justify-center mx-auto">
            <Package className="w-6 h-6" />
          </div>

          <div className="max-w-md mx-auto space-y-1.5">
            <h3 className="font-display text-lg font-bold text-neutral-900">
              {products.length === 0
                ? 'Belum ada produk tersimpan'
                : 'Produk tidak ditemukan'}
            </h3>
            <p className="text-sm text-neutral-600">
              {products.length === 0
                ? 'Tambahkan produk pertama Anda agar siap digunakan pada menu kasir dan stok barang.'
                : 'Tidak ada produk sesuai kata kunci atau filter kategori pilihan Anda.'}
            </p>
          </div>

          <div>
            {products.length === 0 ? (
              <button
                type="button"
                onClick={handleOpenAdd}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#E5C16C]" />
                <span>Tambah Produk Pertama</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleResetFilters}
                className="min-h-[44px] px-5 py-2.5 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-neutral-800 text-sm font-medium transition-colors cursor-pointer"
              >
                Tampilkan Semua Produk
              </button>
            )}
          </div>
        </section>
      ) : (
        <>
          {/* Tabel Rapi untuk Tablet & Laptop */}
          <section className="hidden md:block rounded-2xl bg-white border border-neutral-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F5F7F6] border-b border-neutral-200 text-xs font-semibold text-neutral-600">
                    <th className="py-3.5 px-4 whitespace-nowrap">Kode</th>
                    <th className="py-3.5 px-4">Nama Produk</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Kategori</th>
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">
                      Harga Beli
                    </th>
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">
                      Harga Jual
                    </th>
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">
                      Stok
                    </th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Status Stok</th>
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 text-sm">
                  {filteredProducts.map((product) => {
                    const status = getStockStatus(product.stock, minThreshold);
                    return (
                      <tr
                        key={product.id}
                        className="hover:bg-[#F5F7F6]/60 transition-colors"
                      >
                        <td className="py-3.5 px-4 font-mono text-xs font-medium text-neutral-700 whitespace-nowrap">
                          {product.code}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-neutral-900">
                          {product.name}
                        </td>
                        <td className="py-3.5 px-4 text-neutral-600 whitespace-nowrap">
                          {product.category}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-neutral-700 whitespace-nowrap">
                          {formatRupiah(product.buyPrice)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-neutral-900 whitespace-nowrap">
                          {formatRupiah(product.sellPrice)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-neutral-900 whitespace-nowrap">
                          {product.stock}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {status === 'habis' && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              <span>Stok Habis</span>
                            </span>
                          )}
                          {status === 'menipis' && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              <span>Hampir Habis</span>
                            </span>
                          )}
                          {status === 'tersedia' && (
                            <span className="text-xs font-medium text-[#134E3A]">
                              Tersedia
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(product)}
                              aria-label={`Edit ${product.name}`}
                              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-neutral-200 bg-white hover:bg-[#F5F7F6] text-xs font-medium text-neutral-700 hover:text-[#134E3A] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingProduct(product)}
                              aria-label={`Hapus ${product.name}`}
                              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-xs font-medium text-red-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Hapus</span>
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

          {/* Tampilan Daftar Kartu Rapi untuk HP */}
          <section className="md:hidden space-y-3" aria-label="Daftar Produk Mobile">
            {filteredProducts.map((product) => {
              const status = getStockStatus(product.stock, minThreshold);
              return (
                <article
                  key={product.id}
                  className="rounded-2xl bg-white border border-neutral-200 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs text-neutral-500 font-mono">
                      {product.code} <span className="font-sans">· {product.category}</span>
                    </p>
                    {status === 'habis' && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 shrink-0">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Stok Habis</span>
                      </span>
                    )}
                    {status === 'menipis' && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 shrink-0">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Hampir Habis</span>
                      </span>
                    )}
                    {status === 'tersedia' && (
                      <span className="text-xs font-medium text-[#134E3A] shrink-0">
                        Tersedia
                      </span>
                    )}
                  </div>

                  <h3 className="font-display text-base font-bold text-neutral-900">
                    {product.name}
                  </h3>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-neutral-100 text-xs">
                    <div>
                      <span className="text-neutral-500 block">Harga Beli</span>
                      <span className="font-mono tabular-nums font-medium text-neutral-800 mt-0.5 block">
                        {formatRupiah(product.buyPrice)}
                      </span>
                    </div>
                    <div>
                      <span className="text-neutral-500 block">Harga Jual</span>
                      <span className="font-mono tabular-nums font-semibold text-[#134E3A] mt-0.5 block">
                        {formatRupiah(product.sellPrice)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-neutral-500 block">Stok</span>
                      <span className="font-mono tabular-nums font-semibold text-neutral-900 mt-0.5 block">
                        {product.stock} unit
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(product)}
                      className="min-h-[44px] px-3 py-2 rounded-xl border border-neutral-200 bg-white hover:bg-[#F5F7F6] text-xs font-semibold text-neutral-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingProduct(product)}
                      className="min-h-[44px] px-3 py-2 rounded-xl border border-red-200 bg-white hover:bg-red-50 text-xs font-semibold text-red-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        </>
      )}

      {/* Modal Tambah / Edit Produk */}
      <ProductFormModal
        isOpen={isFormOpen}
        editingProduct={editingProduct}
        existingProducts={products}
        onClose={() => {
          setIsFormOpen(false);
          setEditingProduct(null);
        }}
        onSubmit={handleSubmitForm}
      />

      {/* Modal Konfirmasi Hapus Produk */}
      <DeleteProductModal
        product={deletingProduct}
        onCancel={() => setDeletingProduct(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
