export interface ProductCategory {
  id: string;
  storeId: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryMutationResult {
  ok: boolean;
  error?: string;
  category?: ProductCategory;
  categories?: ProductCategory[];
  updatedProductsCount?: number;
  blockingProductCount?: number;
}
