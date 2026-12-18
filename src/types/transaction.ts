export type PaymentMethod = 'Tunai' | 'QRIS' | 'Transfer';

export interface SaleCartItem {
  productId: string;
  code: string;
  name: string;
  price: number;
  costPrice?: number;
  quantity: number;
  subtotal: number;
}

export interface SaleTransaction {
  id: string;
  invoiceNumber: string;
  clientRequestId?: string;
  items: SaleCartItem[];
  subtotalAmount?: number;
  discountAmount?: number;
  totalAmount: number;
  paidAmount: number;
  changeAmount: number;
  paymentMethod: PaymentMethod;
  cashierName: string;
  createdAt: string;
}
