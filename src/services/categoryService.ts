import {
  CategoryMutationResult,
  ProductCategory,
} from '../types/category';
import { Product } from '../types/product';
import {
  DEFAULT_PRODUCT_CATEGORIES,
  getStorage,
  loadProducts,
  saveProducts,
} from './productService';

export const CATEGORIES_STORAGE_KEY = 'kasirku_categories_v1';
export const CATEGORIES_UPDATED_EVENT = 'kasirku:categories-updated';

function emitCategoriesUpdated(storeId: string): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(CATEGORIES_UPDATED_EVENT, { detail: { storeId } })
    );
  }
}

function normalizeCategoryRecord(raw: unknown): ProductCategory | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<ProductCategory>;
  if (!r.id || !r.storeId || !r.name) return null;
  const now = new Date().toISOString();
  return {
    id: String(r.id),
    storeId: String(r.storeId),
    name: String(r.name).trim(),
    description: r.description ? String(r.description).trim() : '',
    createdAt: r.createdAt ? String(r.createdAt) : now,
    updatedAt: r.updatedAt ? String(r.updatedAt) : now,
  };
}

export function loadAllCategories(
  storage: Storage | null = getStorage()
): ProductCategory[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(CATEGORIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeCategoryRecord)
      .filter((item): item is ProductCategory => item !== null);
  } catch {
    return [];
  }
}

function saveAllCategories(
  categories: ProductCategory[],
  storeId: string,
  storage: Storage | null = getStorage()
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(categories));
    emitCategoriesUpdated(storeId);
    return true;
  } catch {
    return false;
  }
}

export const DEFAULT_CATEGORY_DESCRIPTIONS: Record<string, string> = {
  minuman: 'Kopi, teh, air mineral, susu, jus, dan minuman kemasan.',
  makanan: 'Makanan siap saji, roti, mie, serta hidangan utama.',
  sembako: 'Beras, gula pasir, minyak goreng, tepung, dan bahan pokok.',
  'snack & kue': 'Keripik, biskuit, kue kering, serta makanan ringan.',
  'kebutuhan harian': 'Sabun, tisu, deterjen, dan perlengkapan rumah tangga.',
  lainnya: 'Barang dagangan tambahan di luar kelompok utama toko.',
};

export interface RecommendedCategoryPreset {
  name: string;
  description: string;
}

export const RECOMMENDED_STORE_CATEGORIES: RecommendedCategoryPreset[] = [
  {
    name: 'Bumbu Dapur',
    description: 'Kecap, saus, penyedap rasa, garam, dan rempah kemasan.',
  },
  {
    name: 'Produk Dingin',
    description: 'Es krim, yoghurt, keju, sosis, dan makanan beku.',
  },
  {
    name: 'Perawatan Diri',
    description: 'Sampo, pasta gigi, sabun mandi, dan produk kebersihan.',
  },
  {
    name: 'Alat Tulis',
    description: 'Buku tulis, pulpen, pensil, lem, dan perlengkapan kantor.',
  },
  {
    name: 'Kesehatan',
    description: 'Vitamin, minyak angin, plester, dan obat bebas.',
  },
  {
    name: 'Elektronik & Aksesoris',
    description: 'Baterai, kabel pengisi daya, lampu LED, dan aksesoris.',
  },
];

function getDefaultDescriptionForName(name: string): string {
  const key = name.trim().toLowerCase();
  return DEFAULT_CATEGORY_DESCRIPTIONS[key] ?? `Kelompok produk ${name.trim()}`;
}

function isLegacyPlaceholderDescription(cat: ProductCategory): boolean {
  const trimmed = (cat.description || '').trim();
  if (!trimmed) return true;
  return trimmed === `Kelompok produk ${cat.name}`;
}

function ensureStoreCategoriesInitialized(
  storeId: string,
  storage: Storage | null = getStorage()
): ProductCategory[] {
  const safeStoreId = storeId || 'toko_utama';
  const all = loadAllCategories(storage);
  const existingForStore = all.filter((cat) => cat.storeId === safeStoreId);

  if (existingForStore.length > 0) {
    // Lengkapi keterangan bawaan hanya pada kategori yang masih memakai teks awal generik
    let enriched = false;
    const upgradedAll = all.map((cat) => {
      if (cat.storeId !== safeStoreId) return cat;
      const betterDesc =
        DEFAULT_CATEGORY_DESCRIPTIONS[cat.name.trim().toLowerCase()];
      if (betterDesc && isLegacyPlaceholderDescription(cat)) {
        enriched = true;
        return { ...cat, description: betterDesc };
      }
      return cat;
    });

    if (enriched && storage) {
      saveAllCategories(upgradedAll, safeStoreId, storage);
      return upgradedAll.filter((cat) => cat.storeId === safeStoreId);
    }

    return existingForStore;
  }

  // Bangun daftar awal non-destruktif dari kategori bawaan serta kategori produk yang sudah tersimpan
  const uniqueNames = new Map<string, string>();
  DEFAULT_PRODUCT_CATEGORIES.forEach((name) => {
    const clean = name.trim();
    if (clean) uniqueNames.set(clean.toLowerCase(), clean);
  });

  const existingProducts = loadProducts(storage);
  existingProducts.forEach((product) => {
    const clean = product.category?.trim();
    if (clean && !uniqueNames.has(clean.toLowerCase())) {
      uniqueNames.set(clean.toLowerCase(), clean);
    }
  });

  const now = new Date().toISOString();
  const seeded: ProductCategory[] = Array.from(uniqueNames.values()).map(
    (name, idx) => ({
      id: `cat_${safeStoreId}_${idx + 1}_${Date.now().toString(36)}`,
      storeId: safeStoreId,
      name,
      description: getDefaultDescriptionForName(name),
      createdAt: now,
      updatedAt: now,
    })
  );

  if (storage) {
    saveAllCategories([...all, ...seeded], safeStoreId, storage);
  }

  return seeded;
}

export function loadCategoriesForStore(
  storeId: string,
  storage: Storage | null = getStorage()
): ProductCategory[] {
  return [...ensureStoreCategoriesInitialized(storeId, storage)].sort((a, b) =>
    a.name.localeCompare(b.name, 'id')
  );
}

export function getCategoryNamesForStore(
  storeId: string,
  storage: Storage | null = getStorage()
): string[] {
  return loadCategoriesForStore(storeId, storage).map((c) => c.name);
}

export function getProductsUsingCategory(
  categoryName: string,
  products: Product[] = loadProducts()
): Product[] {
  const target = categoryName.trim().toLowerCase();
  if (!target) return [];
  return products.filter(
    (product) => (product.category || '').trim().toLowerCase() === target
  );
}

export function createCategory(
  storeId: string,
  input: { name: string; description?: string },
  storage: Storage | null = getStorage()
): CategoryMutationResult {
  const safeStoreId = storeId || 'toko_utama';
  const name = input.name.trim();
  const description = (input.description || '').trim();

  if (name.length < 2) {
    return {
      ok: false,
      error: 'Nama kategori wajib diisi minimal 2 karakter.',
    };
  }
  if (name.length > 60) {
    return {
      ok: false,
      error: 'Nama kategori maksimal 60 karakter.',
    };
  }

  ensureStoreCategoriesInitialized(safeStoreId, storage);
  const all = loadAllCategories(storage);
  const duplicate = all.some(
    (cat) =>
      cat.storeId === safeStoreId &&
      cat.name.toLowerCase() === name.toLowerCase()
  );

  if (duplicate) {
    return {
      ok: false,
      error: `Kategori "${name}" sudah terdaftar di toko Anda.`,
    };
  }

  const now = new Date().toISOString();
  const newCategory: ProductCategory = {
    id: `cat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    storeId: safeStoreId,
    name,
    description,
    createdAt: now,
    updatedAt: now,
  };

  const nextAll = [...all, newCategory];
  const saved = saveAllCategories(nextAll, safeStoreId, storage);
  if (!saved && storage) {
    return {
      ok: false,
      error: 'Gagal menyimpan kategori baru ke penyimpanan perangkat.',
    };
  }

  return {
    ok: true,
    category: newCategory,
    categories: nextAll
      .filter((c) => c.storeId === safeStoreId)
      .sort((a, b) => a.name.localeCompare(b.name, 'id')),
  };
}

export function updateCategory(
  storeId: string,
  categoryId: string,
  input: { name: string; description?: string },
  storage: Storage | null = getStorage()
): CategoryMutationResult {
  const safeStoreId = storeId || 'toko_utama';
  const nextName = input.name.trim();
  const nextDescription = (input.description || '').trim();

  if (nextName.length < 2) {
    return {
      ok: false,
      error: 'Nama kategori wajib diisi minimal 2 karakter.',
    };
  }
  if (nextName.length > 60) {
    return {
      ok: false,
      error: 'Nama kategori maksimal 60 karakter.',
    };
  }

  const all = loadAllCategories(storage);
  const target = all.find((cat) => cat.id === categoryId);

  if (!target) {
    return { ok: false, error: 'Kategori tidak ditemukan.' };
  }
  if (target.storeId !== safeStoreId) {
    return {
      ok: false,
      error: 'Akses ditolak. Anda hanya dapat mengubah kategori milik toko Anda.',
    };
  }

  const duplicate = all.some(
    (cat) =>
      cat.storeId === safeStoreId &&
      cat.id !== target.id &&
      cat.name.toLowerCase() === nextName.toLowerCase()
  );
  if (duplicate) {
    return {
      ok: false,
      error: `Nama kategori "${nextName}" sudah digunakan kategori lain.`,
    };
  }

  const oldName = target.name;
  const updated: ProductCategory = {
    ...target,
    name: nextName,
    description: nextDescription,
    updatedAt: new Date().toISOString(),
  };

  const nextAll = all.map((cat) => (cat.id === target.id ? updated : cat));
  const saved = saveAllCategories(nextAll, safeStoreId, storage);
  if (!saved && storage) {
    return {
      ok: false,
      error: 'Gagal menyimpan perubahan kategori.',
    };
  }

  // Sinkronkan nama kategori baru ke seluruh produk yang memakainya agar data tetap utuh
  let updatedProductsCount = 0;
  if (oldName.toLowerCase() !== nextName.toLowerCase()) {
    const products = loadProducts(storage);
    const syncedProducts = products.map((product) => {
      if ((product.category || '').trim().toLowerCase() === oldName.toLowerCase()) {
        updatedProductsCount += 1;
        return {
          ...product,
          category: nextName,
          updatedAt: new Date().toISOString(),
        };
      }
      return product;
    });
    if (updatedProductsCount > 0) {
      saveProducts(syncedProducts, storage);
    }
  }

  return {
    ok: true,
    category: updated,
    categories: nextAll
      .filter((c) => c.storeId === safeStoreId)
      .sort((a, b) => a.name.localeCompare(b.name, 'id')),
    updatedProductsCount,
  };
}

export function deleteCategory(
  storeId: string,
  categoryId: string,
  storage: Storage | null = getStorage()
): CategoryMutationResult {
  const safeStoreId = storeId || 'toko_utama';
  const all = loadAllCategories(storage);
  const target = all.find((cat) => cat.id === categoryId);

  if (!target) {
    return { ok: false, error: 'Kategori tidak ditemukan.' };
  }
  if (target.storeId !== safeStoreId) {
    return {
      ok: false,
      error: 'Akses ditolak. Anda hanya dapat menghapus kategori milik toko Anda.',
    };
  }

  const products = loadProducts(storage);
  const linkedProducts = getProductsUsingCategory(target.name, products);
  if (linkedProducts.length > 0) {
    return {
      ok: false,
      blockingProductCount: linkedProducts.length,
      error: `Kategori "${target.name}" masih digunakan oleh ${linkedProducts.length} produk. Pindahkan atau ubah kategori produk tersebut terlebih dahulu sebelum menghapus.`,
    };
  }

  const nextAll = all.filter((cat) => cat.id !== target.id);
  const saved = saveAllCategories(nextAll, safeStoreId, storage);
  if (!saved && storage) {
    return {
      ok: false,
      error: 'Gagal menghapus kategori dari penyimpanan perangkat.',
    };
  }

  return {
    ok: true,
    category: target,
    categories: nextAll
      .filter((c) => c.storeId === safeStoreId)
      .sort((a, b) => a.name.localeCompare(b.name, 'id')),
  };
}

export function formatCategoryUpdatedDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}
