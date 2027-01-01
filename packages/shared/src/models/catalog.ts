import type { Table, Shop } from './shop';

export interface Need {
  ingredient_id: string;
  quantity: number;
}

export interface Topping {
  name: string;
  extra: number;
  ingredient_id?: string;
  quantity?: number;
  available?: boolean;
}

export interface Variant {
  name: string;
  extra: number;
  factor: number;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  photo: string;
  variants: Variant[];
  toppings?: Topping[];
  active: boolean;
  position: number;
  available: number | null;
  recipe?: Need[];
  est_cost?: number;
}

export type Catalog = { products: Product[]; tables: Table[] };

export type PublicMenu = {
  name: string;
  address: string;
  table_name: string;
  open: boolean;
  products: Product[];
  mode: Shop['qr_mode'];
  demo: boolean;
};
