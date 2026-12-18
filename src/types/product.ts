export interface Product {
  id: string;
  code: string;
  name: string;
  category: string;
  buyPrice: number;
  sellPrice: number;
  stock: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductFormInput {
  code: string;
  name: string;
  category: string;
  buyPrice: number;
  sellPrice: number;
  stock: number;
}

export type StockStatus = 'habis' | 'menipis' | 'tersedia';

export type StockStatusFilter = 'bermasalah' | 'semua' | 'menipis' | 'habis' | 'aman';

export interface StockSettings {
  minStockThreshold: number;
}

export interface TransactionEligibility {
  allowed: boolean;
  reason?: string;
}

export interface StockAdjustmentResult {
  ok: boolean;
  products: Product[];
  updatedProduct?: Product;
  error?: string;
}

export type StockMovementType = 'masuk' | 'keluar';

export interface StockMovementRecord {
  id: string;
  productId: string;
  productCode: string;
  productName: string;
  type: StockMovementType;
  quantity: number;
  previousStock: number;
  newStock: number;
  reason: string;
  referenceId?: string;
  movementDate?: string;
  createdAt: string;
}


