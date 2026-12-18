import {
  Product,
  ProductFormInput,
  StockAdjustmentResult,
  StockMovementRecord,
  StockMovementType,
  StockStatus,
  StockStatusFilter,
  TransactionEligibility,
} from '../types/product';

export const PRODUCTS_STORAGE_KEY = 'kasirku_products_v1';
export const STOCK_SETTINGS_STORAGE_KEY = 'kasirku_stock_settings_v1';
export const STOCK_HISTORY_STORAGE_KEY = 'kasirku_stock_history_v1';
export const DEFAULT_MIN_STOCK_THRESHOLD = 5;
export const LOW_STOCK_THRESHOLD = DEFAULT_MIN_STOCK_THRESHOLD;

export const DEFAULT_PRODUCT_CATEGORIES: string[] = [
  'Minuman',
  'Makanan',
  'Sembako',
  'Snack & Kue',
  'Kebutuhan Harian',
  'Lainnya',
];

const INITIAL_SAMPLE_PRODUCTS: Product[] = [
  {
    id: 'prd_initial_1',
    code: 'PRD-001',
    name: 'Kopi Susu Gula Aren',
    category: 'Minuman',
    buyPrice: 9000,
    sellPrice: 15000,
    stock: 24,
    createdAt: '2026-12-01T08:00:00.000Z',
    updatedAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'prd_initial_2',
    code: 'PRD-002',
    name: 'Teh Melati Botol 350ml',
    category: 'Minuman',
    buyPrice: 3500,
    sellPrice: 6000,
    stock: 4,
    createdAt: '2026-12-01T08:05:00.000Z',
    updatedAt: '2026-12-01T08:05:00.000Z',
  },
  {
    id: 'prd_initial_3',
    code: 'PRD-003',
    name: 'Roti Bakar Cokelat Keju',
    category: 'Makanan',
    buyPrice: 8000,
    sellPrice: 14000,
    stock: 12,
    createdAt: '2026-12-01T08:10:00.000Z',
    updatedAt: '2026-12-01T08:10:00.000Z',
  },
  {
    id: 'prd_initial_4',
    code: 'PRD-004',
    name: 'Gula Pasir Kemasan 1kg',
    category: 'Sembako',
    buyPrice: 14500,
    sellPrice: 17500,
    stock: 3,
    createdAt: '2026-12-01T08:15:00.000Z',
    updatedAt: '2026-12-01T08:15:00.000Z',
  },
  {
    id: 'prd_initial_5',
    code: 'PRD-005',
    name: 'Keripik Singkong Balado',
    category: 'Snack & Kue',
    buyPrice: 6500,
    sellPrice: 10000,
    stock: 0,
    createdAt: '2026-12-01T08:20:00.000Z',
    updatedAt: '2026-12-01T08:20:00.000Z',
  },
];

export function getStorage(): Storage | null {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

export function getStockStatus(
  stock: number,
  minThreshold: number = DEFAULT_MIN_STOCK_THRESHOLD
): StockStatus {
  if (stock <= 0) return 'habis';
  if (stock <= minThreshold) return 'menipis';
  return 'tersedia';
}

export function getStockStatusLabel(status: StockStatus): 'Aman' | 'Menipis' | 'Habis' {
  switch (status) {
    case 'habis':
      return 'Habis';
    case 'menipis':
      return 'Menipis';
    case 'tersedia':
      return 'Aman';
  }
}

export function loadMinStockThreshold(
  storage: Storage | null = getStorage()
): number {
  if (!storage) return DEFAULT_MIN_STOCK_THRESHOLD;

  try {
    const raw = storage.getItem(STOCK_SETTINGS_STORAGE_KEY);
    if (raw === null) {
      storage.setItem(
        STOCK_SETTINGS_STORAGE_KEY,
        JSON.stringify({ minStockThreshold: DEFAULT_MIN_STOCK_THRESHOLD })
      );
      return DEFAULT_MIN_STOCK_THRESHOLD;
    }
    const parsed = JSON.parse(raw) as { minStockThreshold?: unknown };
    const value = Number(parsed?.minStockThreshold);
    if (!Number.isFinite(value) || value < 0) {
      return DEFAULT_MIN_STOCK_THRESHOLD;
    }
    return Math.floor(value);
  } catch {
    return DEFAULT_MIN_STOCK_THRESHOLD;
  }
}

export function saveMinStockThreshold(
  threshold: number,
  storage: Storage | null = getStorage()
): number {
  const sanitized = Number.isFinite(threshold)
    ? Math.max(0, Math.floor(threshold))
    : DEFAULT_MIN_STOCK_THRESHOLD;

  if (storage) {
    try {
      storage.setItem(
        STOCK_SETTINGS_STORAGE_KEY,
        JSON.stringify({ minStockThreshold: sanitized })
      );
    } catch {
      // Abaikan jika penyimpanan dibatasi
    }
  }
  return sanitized;
}

export function loadProducts(storage: Storage | null = getStorage()): Product[] {
  if (!storage) return [...INITIAL_SAMPLE_PRODUCTS];

  try {
    const raw = storage.getItem(PRODUCTS_STORAGE_KEY);
    if (raw === null) {
      storage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(INITIAL_SAMPLE_PRODUCTS));
      return [...INITIAL_SAMPLE_PRODUCTS];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed as Product[];
  } catch {
    return [];
  }
}

export function saveProducts(
  products: Product[],
  storage: Storage | null = getStorage()
): void {
  if (!storage) return;
  try {
    storage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
  } catch {
    // Abaikan jika penyimpanan penuh/dibatasi
  }
}

export function loadStockHistory(
  storage: Storage | null = getStorage()
): StockMovementRecord[] {
  if (!storage) return [];

  try {
    const raw = storage.getItem(STOCK_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as StockMovementRecord[];
  } catch {
    return [];
  }
}

export function saveStockHistory(
  history: StockMovementRecord[],
  storage: Storage | null = getStorage()
): void {
  if (!storage) return;
  try {
    storage.setItem(STOCK_HISTORY_STORAGE_KEY, JSON.stringify(history));
  } catch {
    // Abaikan jika penyimpanan dibatasi
  }
}

export function appendStockMovements(
  entries: Omit<StockMovementRecord, 'id' | 'createdAt'>[],
  storage: Storage | null = getStorage(),
  createdAtOverride?: string
): StockMovementRecord[] {
  const existing = loadStockHistory(storage);
  const now = createdAtOverride ?? new Date().toISOString();

  const newRecords: StockMovementRecord[] = entries.map((entry, idx) => ({
    ...entry,
    id: `stk_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: now,
  }));

  const next = [...newRecords, ...existing];
  saveStockHistory(next, storage);
  return next;
}

export function generateProductId(): string {
  return `prd_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createProductRecord(
  existingProducts: Product[],
  input: ProductFormInput,
  storage: Storage | null = getStorage()
): Product[] {
  const now = new Date().toISOString();
  const initialStock = Math.max(0, Math.floor(input.stock));
  const newProduct: Product = {
    id: generateProductId(),
    code: input.code.trim().toUpperCase(),
    name: input.name.trim(),
    category: input.category.trim(),
    buyPrice: Math.max(0, Math.round(input.buyPrice)),
    sellPrice: Math.max(0, Math.round(input.sellPrice)),
    stock: initialStock,
    createdAt: now,
    updatedAt: now,
  };

  const next = [newProduct, ...existingProducts];
  saveProducts(next, storage);

  if (initialStock > 0) {
    appendStockMovements(
      [
        {
          productId: newProduct.id,
          productCode: newProduct.code,
          productName: newProduct.name,
          type: 'masuk',
          quantity: initialStock,
          previousStock: 0,
          newStock: initialStock,
          reason: 'Stok awal produk baru',
        },
      ],
      storage,
      now
    );
  }

  return next;
}

export function updateProductRecord(
  existingProducts: Product[],
  productId: string,
  input: ProductFormInput,
  storage: Storage | null = getStorage()
): Product[] {
  const now = new Date().toISOString();
  const previous = existingProducts.find((item) => item.id === productId);
  const nextStock = Math.max(0, Math.floor(input.stock));
  const nextCode = input.code.trim().toUpperCase();
  const nextName = input.name.trim();

  const next = existingProducts.map((item) => {
    if (item.id !== productId) return item;
    return {
      ...item,
      code: nextCode,
      name: nextName,
      category: input.category.trim(),
      buyPrice: Math.max(0, Math.round(input.buyPrice)),
      sellPrice: Math.max(0, Math.round(input.sellPrice)),
      stock: nextStock,
      updatedAt: now,
    };
  });

  saveProducts(next, storage);

  if (previous && previous.stock !== nextStock) {
    const diff = nextStock - previous.stock;
    const type: StockMovementType = diff > 0 ? 'masuk' : 'keluar';
    appendStockMovements(
      [
        {
          productId,
          productCode: nextCode,
          productName: nextName,
          type,
          quantity: Math.abs(diff),
          previousStock: previous.stock,
          newStock: nextStock,
          reason: 'Penyesuaian stok melalui edit produk',
        },
      ],
      storage,
      now
    );
  }

  return next;
}

export function deleteProductRecord(
  existingProducts: Product[],
  productId: string,
  storage: Storage | null = getStorage()
): Product[] {
  const next = existingProducts.filter((item) => item.id !== productId);
  saveProducts(next, storage);
  return next;
}

export function filterProducts(
  products: Product[],
  searchQuery: string,
  selectedCategory: string,
  onlyLowStock = false,
  minThreshold: number = DEFAULT_MIN_STOCK_THRESHOLD
): Product[] {
  const query = searchQuery.trim().toLowerCase();

  return products.filter((product) => {
    const matchesQuery =
      query.length === 0 ||
      product.name.toLowerCase().includes(query) ||
      product.code.toLowerCase().includes(query);

    const matchesCategory =
      selectedCategory === 'Semua' || product.category === selectedCategory;

    const matchesStock = !onlyLowStock || product.stock <= minThreshold;

    return matchesQuery && matchesCategory && matchesStock;
  });
}

export function filterProductsByStockStatus(
  products: Product[],
  statusFilter: StockStatusFilter,
  minThreshold: number = DEFAULT_MIN_STOCK_THRESHOLD,
  searchQuery = ''
): Product[] {
  const query = searchQuery.trim().toLowerCase();

  const filtered = products.filter((product) => {
    const matchesQuery =
      query.length === 0 ||
      product.name.toLowerCase().includes(query) ||
      product.code.toLowerCase().includes(query) ||
      product.category.toLowerCase().includes(query);

    if (!matchesQuery) return false;

    const status = getStockStatus(product.stock, minThreshold);
    switch (statusFilter) {
      case 'bermasalah':
        return status === 'habis' || status === 'menipis';
      case 'habis':
        return status === 'habis';
      case 'menipis':
        return status === 'menipis';
      case 'aman':
        return status === 'tersedia';
      case 'semua':
      default:
        return true;
    }
  });

  return [...filtered].sort((a, b) => a.stock - b.stock);
}

export function canProcessProductTransaction(
  product: Product,
  requestedQuantity = 1
): TransactionEligibility {
  if (product.stock <= 0) {
    return {
      allowed: false,
      reason: `Produk "${product.name}" (${product.code}) berstatus HABIS dan tidak dapat diproses dalam transaksi.`,
    };
  }

  if (requestedQuantity <= 0 || !Number.isInteger(requestedQuantity)) {
    return {
      allowed: false,
      reason: 'Jumlah transaksi harus berupa angka bulat minimal 1.',
    };
  }

  if (requestedQuantity > product.stock) {
    return {
      allowed: false,
      reason: `Stok "${product.name}" hanya tersisa ${product.stock} unit, tidak cukup untuk permintaan sejumlah ${requestedQuantity}.`,
    };
  }

  return { allowed: true };
}

export function adjustProductStock(
  existingProducts: Product[],
  productId: string,
  delta: number,
  mode: 'restock' | 'transaction',
  storage: Storage | null = getStorage(),
  customReason?: string,
  referenceId?: string,
  movementDate?: string
): StockAdjustmentResult {
  const target = existingProducts.find((item) => item.id === productId);
  if (!target) {
    return {
      ok: false,
      products: existingProducts,
      error: 'Produk tidak ditemukan.',
    };
  }

  if (!Number.isInteger(delta) || delta === 0) {
    return {
      ok: false,
      products: existingProducts,
      error: 'Jumlah perubahan stok harus berupa angka bulat selain 0.',
    };
  }

  if (mode === 'restock' && delta < 0) {
    return {
      ok: false,
      products: existingProducts,
      error: 'Penambahan stok masuk harus bernilai positif.',
    };
  }

  if (mode === 'transaction') {
    const qty = Math.abs(delta);
    const check = canProcessProductTransaction(target, qty);
    if (!check.allowed) {
      return {
        ok: false,
        products: existingProducts,
        error: check.reason,
      };
    }
  }

  const previousStock = target.stock;
  const nextStock =
    mode === 'transaction'
      ? previousStock - Math.abs(delta)
      : previousStock + Math.abs(delta);

  const now = new Date().toISOString();
  let updatedProduct: Product | undefined;

  const next = existingProducts.map((item) => {
    if (item.id !== productId) return item;
    updatedProduct = {
      ...item,
      stock: nextStock,
      updatedAt: now,
    };
    return updatedProduct;
  });

  saveProducts(next, storage);

  const movementType: StockMovementType =
    mode === 'restock' ? 'masuk' : 'keluar';

  appendStockMovements(
    [
      {
        productId: target.id,
        productCode: target.code,
        productName: target.name,
        type: movementType,
        quantity: Math.abs(delta),
        previousStock,
        newStock: nextStock,
        reason:
          customReason?.trim() ||
          (mode === 'restock'
            ? 'Penambahan stok masuk'
            : 'Pengurangan stok transaksi penjualan'),
        referenceId,
        movementDate,
      },
    ],
    storage,
    now
  );

  return {
    ok: true,
    products: next,
    updatedProduct,
  };
}

export interface OutgoingStockInput {
  productId: string;
  quantity: number;
  date: string;
  reason: string;
}

export function recordOutgoingStock(
  existingProducts: Product[],
  input: OutgoingStockInput,
  storage: Storage | null = getStorage()
): StockAdjustmentResult {
  const target = existingProducts.find((item) => item.id === input.productId);
  if (!target) {
    return {
      ok: false,
      products: existingProducts,
      error: 'Pilih produk yang valid terlebih dahulu.',
    };
  }

  if (target.stock <= 0) {
    return {
      ok: false,
      products: existingProducts,
      error: `Stok "${target.name}" saat ini 0 (HABIS) dan tidak dapat dikeluarkan.`,
    };
  }

  if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
    return {
      ok: false,
      products: existingProducts,
      error: 'Jumlah stok keluar harus berupa angka bulat minimal 1 unit.',
    };
  }

  if (input.quantity > target.stock) {
    return {
      ok: false,
      products: existingProducts,
      error: `Jumlah keluar (${input.quantity} unit) melebihi sisa stok tersedia (${target.stock}).`,
    };
  }

  if (!input.date.trim()) {
    return {
      ok: false,
      products: existingProducts,
      error: 'Tanggal stok keluar wajib diisi.',
    };
  }

  if (!input.reason.trim()) {
    return {
      ok: false,
      products: existingProducts,
      error: 'Keterangan atau alasan stok keluar wajib diisi.',
    };
  }

  return adjustProductStock(
    existingProducts,
    input.productId,
    -input.quantity,
    'transaction',
    storage,
    input.reason.trim(),
    undefined,
    input.date.trim()
  );
}

export function deductStockForSale(
  items: { productId: string; quantity: number }[],
  invoiceNumber: string,
  storage: Storage | null = getStorage()
): { ok: boolean; products: Product[]; error?: string } {
  const currentProducts = loadProducts(storage);

  if (items.length === 0) {
    return {
      ok: false,
      products: currentProducts,
      error: 'Keranjang transaksi masih kosong.',
    };
  }

  // Validasi seluruh item terlebih dahulu sebelum memotong stok
  const qtyByProduct = new Map<string, number>();
  for (const item of items) {
    const prev = qtyByProduct.get(item.productId) ?? 0;
    qtyByProduct.set(item.productId, prev + item.quantity);
  }

  for (const [productId, totalQty] of qtyByProduct.entries()) {
    const product = currentProducts.find((p) => p.id === productId);
    if (!product) {
      return {
        ok: false,
        products: currentProducts,
        error: 'Salah satu produk dalam transaksi tidak ditemukan.',
      };
    }
    const eligibility = canProcessProductTransaction(product, totalQty);
    if (!eligibility.allowed) {
      return {
        ok: false,
        products: currentProducts,
        error: eligibility.reason,
      };
    }
  }

  const now = new Date().toISOString();
  const movements: Omit<StockMovementRecord, 'id' | 'createdAt'>[] = [];

  const updatedProducts = currentProducts.map((product) => {
    const soldQty = qtyByProduct.get(product.id);
    if (!soldQty) return product;

    const newStock = product.stock - soldQty;
    movements.push({
      productId: product.id,
      productCode: product.code,
      productName: product.name,
      type: 'keluar',
      quantity: soldQty,
      previousStock: product.stock,
      newStock,
      reason: `Penjualan kasir · ${invoiceNumber}`,
      referenceId: invoiceNumber,
    });

    return {
      ...product,
      stock: newStock,
      updatedAt: now,
    };
  });

  saveProducts(updatedProducts, storage);
  appendStockMovements(movements, storage, now);

  return {
    ok: true,
    products: updatedProducts,
  };
}

export function summarizeProducts(
  products: Product[],
  minThreshold: number = DEFAULT_MIN_STOCK_THRESHOLD
) {
  const totalProducts = products.length;
  const totalStock = products.reduce((sum, item) => sum + item.stock, 0);
  const lowStockCount = products.filter(
    (item) => item.stock > 0 && item.stock <= minThreshold
  ).length;
  const outOfStockCount = products.filter((item) => item.stock <= 0).length;
  const safeStockCount = products.filter((item) => item.stock > minThreshold).length;

  return {
    totalProducts,
    totalStock,
    safeStockCount,
    lowStockCount,
    outOfStockCount,
    warningCount: lowStockCount + outOfStockCount,
  };
}
