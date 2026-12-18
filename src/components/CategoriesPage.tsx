import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Package,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Tags,
  Trash2,
  X,
} from 'lucide-react';
import { formatRupiah } from '../config/appConfig';
import {
  CATEGORIES_UPDATED_EVENT,
  createCategory,
  deleteCategory,
  formatCategoryUpdatedDate,
  getProductsUsingCategory,
  loadCategoriesForStore,
  RECOMMENDED_STORE_CATEGORIES,
  updateCategory,
} from '../services/categoryService';
import { loadProducts } from '../services/productService';
import { AuthUser } from '../types/auth';
import { ProductCategory } from '../types/category';
import { Product } from '../types/product';

interface CategoriesPageProps {
  user: AuthUser;
  onOpenProducts: () => void;
}

export function CategoriesPage({ user, onOpenProducts }: CategoriesPageProps) {
  const [categories, setCategories] = useState<ProductCategory[]>(() =>
    loadCategoriesForStore(user.storeId)
  );
  const [products, setProducts] = useState<Product[]>(() => loadProducts());
  const [searchQuery, setSearchQuery] = useState('');
  const [usageFilter, setUsageFilter] = useState<'semua' | 'digunakan' | 'kosong'>('semua');
  const [expandedCategoryId, setExpandedCategoryId] = useState<string | null>(null);

  // State modal tambah / ubah
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<ProductCategory | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [descInput, setDescInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // State modal konfirmasi hapus
  const [deletingCategory, setDeletingCategory] =
    useState<ProductCategory | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    const syncData = () => {
      setCategories(loadCategoriesForStore(user.storeId));
      setProducts(loadProducts());
    };
    syncData();
    window.addEventListener(CATEGORIES_UPDATED_EVENT, syncData);
    return () => window.removeEventListener(CATEGORIES_UPDATED_EVENT, syncData);
  }, [user.storeId]);

  const productCountsByCategoryId = useMemo(() => {
    const map = new Map<string, Product[]>();
    categories.forEach((cat) => {
      map.set(cat.id, getProductsUsingCategory(cat.name, products));
    });
    return map;
  }, [categories, products]);

  const summary = useMemo(() => {
    let used = 0;
    let empty = 0;
    categories.forEach((cat) => {
      const count = productCountsByCategoryId.get(cat.id)?.length ?? 0;
      if (count > 0) used += 1;
      else empty += 1;
    });
    return {
      total: categories.length,
      used,
      empty,
    };
  }, [categories, productCountsByCategoryId]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categories.filter((cat) => {
      const linkedCount = productCountsByCategoryId.get(cat.id)?.length ?? 0;
      if (usageFilter === 'digunakan' && linkedCount === 0) return false;
      if (usageFilter === 'kosong' && linkedCount > 0) return false;
      if (!q) return true;
      return (
        cat.name.toLowerCase().includes(q) ||
        cat.description.toLowerCase().includes(q)
      );
    });
  }, [categories, searchQuery, usageFilter, productCountsByCategoryId]);

  const availablePresets = useMemo(() => {
    const existingNames = new Set(
      categories.map((cat) => cat.name.trim().toLowerCase())
    );
    return RECOMMENDED_STORE_CATEGORIES.filter(
      (preset) => !existingNames.has(preset.name.toLowerCase())
    );
  }, [categories]);

  const openAddModal = () => {
    setEditingCategory(null);
    setNameInput('');
    setDescInput('');
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditModal = (cat: ProductCategory) => {
    setEditingCategory(cat);
    setNameInput(cat.name);
    setDescInput(cat.description);
    setFormError(null);
    setIsFormOpen(true);
  };

  const openDeleteModal = (cat: ProductCategory) => {
    setDeletingCategory(cat);
    setDeleteError(null);
  };

  const handleSubmitForm = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    if (editingCategory) {
      const res = updateCategory(user.storeId, editingCategory.id, {
        name: nameInput,
        description: descInput,
      });
      if (!res.ok || !res.categories) {
        setFormError(res.error ?? 'Gagal mengubah kategori.');
        return;
      }
      setCategories(res.categories);
      setProducts(loadProducts());
      setIsFormOpen(false);
      setEditingCategory(null);
      const syncInfo =
        res.updatedProductsCount && res.updatedProductsCount > 0
          ? ` (${res.updatedProductsCount} produk ikut diperbarui)`
          : '';
      setFeedback({
        type: 'success',
        message: `Kategori "${res.category?.name}" berhasil diubah${syncInfo}.`,
      });
    } else {
      const res = createCategory(user.storeId, {
        name: nameInput,
        description: descInput,
      });
      if (!res.ok || !res.categories) {
        setFormError(res.error ?? 'Gagal menambahkan kategori.');
        return;
      }
      setCategories(res.categories);
      setIsFormOpen(false);
      setFeedback({
        type: 'success',
        message: `Kategori "${res.category?.name}" berhasil ditambahkan.`,
      });
    }
  };

  const handleConfirmDelete = () => {
    if (!deletingCategory) return;
    setDeleteError(null);

    const res = deleteCategory(user.storeId, deletingCategory.id);
    if (!res.ok || !res.categories) {
      setDeleteError(res.error ?? 'Kategori tidak dapat dihapus.');
      return;
    }

    const removedName = deletingCategory.name;
    setCategories(res.categories);
    setDeletingCategory(null);
    setFeedback({
      type: 'success',
      message: `Kategori "${removedName}" berhasil dihapus.`,
    });
  };

  const deletingLinkedProducts = deletingCategory
    ? productCountsByCategoryId.get(deletingCategory.id) ?? []
    : [];

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header Halaman Kategori */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#134E3A] mb-1">
            <Tags className="w-3.5 h-3.5 text-[#C89B3C]" />
            <span>{user.storeName}</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-neutral-900">
            Kategori Produk
          </h2>
          <p className="text-sm text-neutral-600 mt-1">
            Kelompokkan barang dagangan agar mudah dicari pada menu Produk dan
            saat melayani transaksi di Kasir.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#E5C16C]" />
          <span>Tambah Kategori</span>
        </button>
      </section>

      {/* Ringkasan Kategori */}
      <section
        aria-label="Ringkasan Kategori"
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        <div className="rounded-2xl bg-white border border-neutral-200 p-5">
          <p className="text-xs font-medium text-neutral-500">Total Kategori</p>
          <p className="font-display text-2xl font-bold text-[#134E3A] mt-1 tabular-nums">
            {summary.total}
          </p>
          <p className="text-xs text-neutral-600 mt-1">
            Tersimpan khusus untuk toko ini
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-neutral-200 p-5">
          <p className="text-xs font-medium text-neutral-500">
            Kategori Digunakan
          </p>
          <p className="font-display text-2xl font-bold text-neutral-900 mt-1 tabular-nums">
            {summary.used}
          </p>
          <p className="text-xs text-neutral-600 mt-1">
            Memiliki produk terhubung
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-neutral-200 p-5">
          <p className="text-xs font-medium text-neutral-500">
            Kategori Kosong
          </p>
          <p className="font-display text-2xl font-bold text-neutral-900 mt-1 tabular-nums">
            {summary.empty}
          </p>
          <p className="text-xs text-neutral-600 mt-1">
            Belum dipakai oleh produk
          </p>
        </div>
      </section>

      {/* Pemberitahuan Berhasil / Gagal */}
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3 text-sm flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'border-[#134E3A]/30 bg-[#ECFDF5] text-[#134E3A]'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span className="font-medium">{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Tutup pemberitahuan"
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Pencarian & Tabel Kategori */}
      <section className="rounded-2xl bg-white border border-neutral-200 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama atau keterangan kategori..."
              aria-label="Cari kategori"
              className="w-full min-h-[44px] pl-10 pr-20 py-2 rounded-xl border border-neutral-300 bg-[#F5F7F6] focus:bg-white text-sm text-neutral-900 focus:border-[#134E3A] focus:outline-none focus:ring-2 focus:ring-[#134E3A]/15"
            />
            {searchQuery.trim() !== '' && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[32px] px-2.5 rounded-lg bg-white border border-neutral-300 text-xs font-semibold text-neutral-700 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenProducts}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-xs sm:text-sm font-semibold text-[#134E3A] inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            <Package className="w-4 h-4 text-[#C89B3C]" />
            <span>Lihat Daftar Produk</span>
          </button>
        </div>

        {/* Saringan Status Pemakaian Kategori */}
        <div className="px-4 sm:px-5 py-3 bg-[#F5F7F6]/60 border-b border-neutral-200 flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'semua', label: 'Semua', count: summary.total },
              { id: 'digunakan', label: 'Digunakan', count: summary.used },
              { id: 'kosong', label: 'Kosong', count: summary.empty },
            ] as const
          ).map((tab) => {
            const active = usageFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setUsageFilter(tab.id)}
                aria-pressed={active}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? 'bg-[#134E3A] text-white border-[#134E3A]'
                    : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-[#F5F7F6] text-neutral-600'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {filteredCategories.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <Tags className="w-8 h-8 text-neutral-400 mx-auto" />
            <p className="font-display text-base font-bold text-neutral-900">
              {searchQuery.trim() || usageFilter !== 'semua'
                ? 'Kategori tidak ditemukan'
                : 'Belum ada kategori tersimpan'}
            </p>
            <p className="text-sm text-neutral-600 max-w-sm mx-auto">
              {searchQuery.trim() || usageFilter !== 'semua'
                ? 'Ubah kata kunci pencarian atau pilih saringan status kategori lain.'
                : 'Tambahkan kategori pertama supaya produk toko tertata rapi.'}
            </p>
            <div className="pt-1 flex justify-center gap-2">
              {searchQuery.trim() || usageFilter !== 'semua' ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setUsageFilter('semua');
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-neutral-300 bg-white text-sm font-semibold text-neutral-700 cursor-pointer"
                >
                  Reset Saringan
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openAddModal}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#134E3A] text-white text-sm font-semibold cursor-pointer"
                >
                  Tambah Kategori
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F5F7F6] border-b border-neutral-200 text-xs font-semibold uppercase tracking-wide text-neutral-600">
                  <th className="px-4 sm:px-5 py-3.5 w-14">No</th>
                  <th className="px-4 sm:px-5 py-3.5">Nama Kategori</th>
                  <th className="px-4 sm:px-5 py-3.5 hidden md:table-cell">
                    Keterangan
                  </th>
                  <th className="px-4 sm:px-5 py-3.5 text-center">
                    Jumlah Produk
                  </th>
                  <th className="px-4 sm:px-5 py-3.5 hidden sm:table-cell">
                    Diperbarui
                  </th>
                  <th className="px-4 sm:px-5 py-3.5 text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 text-sm">
                {filteredCategories.map((cat, idx) => {
                  const linkedProducts =
                    productCountsByCategoryId.get(cat.id) ?? [];
                  const linkedCount = linkedProducts.length;
                  const isExpanded = expandedCategoryId === cat.id;
                  return (
                    <React.Fragment key={cat.id}>
                      <tr className="hover:bg-[#F5F7F6]/60 transition-colors">
                        <td className="px-4 sm:px-5 py-3.5 font-mono tabular-nums text-neutral-500">
                          {idx + 1}
                        </td>
                        <td className="px-4 sm:px-5 py-3.5">
                          <p className="font-semibold text-neutral-900">
                            {cat.name}
                          </p>
                          {cat.description && (
                            <p className="text-xs text-neutral-500 md:hidden mt-0.5 line-clamp-2">
                              {cat.description}
                            </p>
                          )}
                        </td>
                        <td className="px-4 sm:px-5 py-3.5 text-neutral-600 hidden md:table-cell">
                          {cat.description || '-'}
                        </td>
                        <td className="px-4 sm:px-5 py-3.5 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedCategoryId(isExpanded ? null : cat.id)
                            }
                            aria-expanded={isExpanded}
                            aria-label={`Lihat daftar produk pada kategori ${cat.name}`}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold tabular-nums border transition-colors cursor-pointer ${
                              linkedCount > 0
                                ? 'bg-[#ECFDF5] text-[#134E3A] border-[#134E3A]/20 hover:bg-[#D1FAE5]/70'
                                : 'bg-[#F5F7F6] text-neutral-600 border-neutral-200 hover:bg-neutral-200/70'
                            }`}
                          >
                            <span>{linkedCount} produk</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </td>
                        <td className="px-4 sm:px-5 py-3.5 text-xs text-neutral-500 hidden sm:table-cell whitespace-nowrap tabular-nums">
                          {formatCategoryUpdatedDate(cat.updatedAt)}
                        </td>
                        <td className="px-4 sm:px-5 py-3.5">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEditModal(cat)}
                              aria-label={`Ubah kategori ${cat.name}`}
                              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-xs font-semibold text-[#134E3A] inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5 text-[#C89B3C]" />
                              <span className="hidden sm:inline">Ubah</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openDeleteModal(cat)}
                              aria-label={`Hapus kategori ${cat.name}`}
                              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-700 inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Hapus</span>
                            </button>
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-[#F5F7F6]/80">
                          <td colSpan={6} className="px-4 sm:px-6 py-4">
                            {linkedProducts.length === 0 ? (
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm text-neutral-600">
                                <span>
                                  Belum ada produk yang dimasukkan ke kategori{' '}
                                  <strong className="text-neutral-900">
                                    {cat.name}
                                  </strong>
                                  .
                                </span>
                                <button
                                  type="button"
                                  onClick={onOpenProducts}
                                  className="text-[#134E3A] font-semibold hover:underline self-start sm:self-auto cursor-pointer"
                                >
                                  Tambah atau Pindahkan Produk →
                                </button>
                              </div>
                            ) : (
                              <div className="space-y-2.5">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-xs font-bold uppercase tracking-wide text-[#134E3A]">
                                    Produk dalam Kategori {cat.name} (
                                    {linkedProducts.length})
                                  </p>
                                  <button
                                    type="button"
                                    onClick={onOpenProducts}
                                    className="text-xs font-semibold text-[#134E3A] hover:underline cursor-pointer"
                                  >
                                    Kelola di Halaman Produk →
                                  </button>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                                  {linkedProducts.map((prod) => (
                                    <div
                                      key={prod.id}
                                      className="rounded-xl bg-white border border-neutral-200 px-3.5 py-2.5 flex items-center justify-between gap-2"
                                    >
                                      <div className="min-w-0">
                                        <p className="text-xs font-semibold text-neutral-900 truncate">
                                          {prod.name}
                                        </p>
                                        <p className="text-[11px] font-mono text-neutral-500">
                                          {prod.code} · Stok{' '}
                                          <span className="tabular-nums font-semibold text-neutral-700">
                                            {prod.stock}
                                          </span>
                                        </p>
                                      </div>
                                      <span className="text-xs font-mono tabular-nums font-semibold text-[#134E3A] shrink-0">
                                        {formatRupiah(prod.sellPrice)}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* MODAL TAMBAH / UBAH KATEGORI */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="category-form-title"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setIsFormOpen(false)}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl border border-neutral-200 shadow-xl">
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between gap-3">
              <h3
                id="category-form-title"
                className="font-display text-lg font-bold text-neutral-900"
              >
                {editingCategory ? 'Ubah Nama Kategori' : 'Tambah Kategori Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                aria-label="Tutup formulir kategori"
                className="min-w-[38px] min-h-[38px] rounded-lg flex items-center justify-center text-neutral-400 hover:text-neutral-700 hover:bg-[#F5F7F6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSubmitForm}
              noValidate
              className="p-5 space-y-4"
            >
              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs sm:text-sm text-red-800 flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="category-name"
                  className="block text-sm font-medium text-neutral-800 mb-1.5"
                >
                  Nama Kategori
                </label>
                <input
                  id="category-name"
                  type="text"
                  required
                  maxLength={60}
                  value={nameInput}
                  onChange={(e) => {
                    setFormError(null);
                    setNameInput(e.target.value);
                  }}
                  placeholder="Contoh: Minuman Dingin"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:border-[#134E3A] focus:outline-none focus:ring-2 focus:ring-[#134E3A]/15"
                />
              </div>

              <div>
                <label
                  htmlFor="category-desc"
                  className="block text-sm font-medium text-neutral-800 mb-1.5"
                >
                  Keterangan (Opsional)
                </label>
                <textarea
                  id="category-desc"
                  rows={3}
                  value={descInput}
                  onChange={(e) => setDescInput(e.target.value)}
                  placeholder="Catatan singkat isi kelompok barang ini"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:border-[#134E3A] focus:outline-none focus:ring-2 focus:ring-[#134E3A]/15"
                />
              </div>

              {!editingCategory && availablePresets.length > 0 && (
                <div className="space-y-2 rounded-xl bg-[#F5F7F6] border border-neutral-200 p-3">
                  <p className="text-xs font-semibold text-neutral-700 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#C89B3C]" />
                    <span>Saran Cepat Kategori</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {availablePresets.map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => {
                          setFormError(null);
                          setNameInput(preset.name);
                          setDescInput(preset.description);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white border border-neutral-300 hover:border-[#134E3A] hover:text-[#134E3A] text-xs font-medium text-neutral-700 transition-colors cursor-pointer"
                      >
                        + {preset.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {editingCategory && (
                <p className="text-xs text-neutral-500 leading-relaxed">
                  Jika nama kategori diubah, produk yang sedang memakai kategori
                  ini akan otomatis ikut diperbarui agar tetap terhubung.
                </p>
              )}

              <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl border border-neutral-300 bg-white text-sm font-semibold text-neutral-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-sm font-semibold cursor-pointer"
                >
                  {editingCategory ? 'Simpan Perubahan' : 'Simpan Kategori'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI HAPUS KATEGORI */}
      {deletingCategory && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="category-delete-title"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setDeletingCategory(null)}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl border border-neutral-200 shadow-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  deletingLinkedProducts.length > 0
                    ? 'bg-[#FDF9EE] text-[#8A6518] border border-[#C89B3C]/40'
                    : 'bg-red-50 text-red-700 border border-red-200'
                }`}
              >
                {deletingLinkedProducts.length > 0 ? (
                  <AlertTriangle className="w-5 h-5" />
                ) : (
                  <Trash2 className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <h3
                  id="category-delete-title"
                  className="font-display text-lg font-bold text-neutral-900"
                >
                  {deletingLinkedProducts.length > 0
                    ? 'Kategori Masih Digunakan'
                    : 'Hapus Kategori?'}
                </h3>
                <p className="text-sm text-neutral-600 mt-1 leading-relaxed">
                  {deletingLinkedProducts.length > 0 ? (
                    <>
                      Kategori{' '}
                      <strong className="text-neutral-900">
                        {deletingCategory.name}
                      </strong>{' '}
                      sedang dipakai oleh{' '}
                      <strong className="text-neutral-900">
                        {deletingLinkedProducts.length} produk
                      </strong>
                      . Pindahkan kategori produk tersebut terlebih dahulu agar
                      data barang tetap aman.
                    </>
                  ) : (
                    <>
                      Anda yakin ingin menghapus kategori{' '}
                      <strong className="text-neutral-900">
                        {deletingCategory.name}
                      </strong>
                      ? Tidak ada produk yang terhubung saat ini.
                    </>
                  )}
                </p>
              </div>
            </div>

            {deletingLinkedProducts.length > 0 && (
              <div className="rounded-xl bg-[#F5F7F6] border border-neutral-200 p-3.5 text-xs text-neutral-700 space-y-1.5">
                <p className="font-semibold text-neutral-800">
                  Produk yang memakai kategori ini:
                </p>
                <ul className="list-disc pl-4 space-y-0.5">
                  {deletingLinkedProducts.slice(0, 5).map((prod) => (
                    <li key={prod.id}>{prod.name}</li>
                  ))}
                </ul>
                {deletingLinkedProducts.length > 5 && (
                  <p className="text-neutral-500">
                    dan {deletingLinkedProducts.length - 5} produk lainnya.
                  </p>
                )}
              </div>
            )}

            {deleteError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
              >
                {deleteError}
              </div>
            )}

            <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingCategory(null)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-neutral-300 bg-white text-sm font-semibold text-neutral-700 cursor-pointer"
              >
                Tutup
              </button>

              {deletingLinkedProducts.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setDeletingCategory(null);
                    onOpenProducts();
                  }}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-sm font-semibold cursor-pointer"
                >
                  Buka Halaman Produk
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Ya, Hapus Kategori
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
