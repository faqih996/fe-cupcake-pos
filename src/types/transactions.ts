import type { Customer } from "./customers";
import type { Product } from "./products";

export interface TransactionItem {
  id: number;
  transaction_id?: number;
  product_id?: number;
  product_name?: string;
  quantity?: number;
  qty?: number;
  price?: number;
  subtotal?: number;
  total?: number;
  product?: Product | null;
}

export interface Transaction {
  id: number;
  code: string;
  customer_id?: number | null;
  subtotal: number;
  tax: number;
  total: number;
  created_at?: string;
  updated_at?: string;
  customer?: Customer | null;
  items?: TransactionItem[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}
