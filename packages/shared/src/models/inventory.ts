export const stockKinds = {
  purchase: 'Nhập hàng',
  count: 'Kiểm kê',
  sale: 'Bán hàng',
  return: 'Hoàn kho',
  waste: 'Hao hụt',
  opening: 'Đầu kỳ',
};

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  note: string;
  active: boolean;
  debt: number;
}

export interface Ingredient {
  id: string;
  name: string;
  unit: string;
  minimum: number;
  target: number;
  supplier_id: string | null;
  supplier_name?: string;
  active: boolean;
  qty: number;
  available: number;
  expired: number;
  expiring: number;
  value: number;
  unit_cost: number;
  next_expiry: string | null;
  daily: number;
  recommend: number;
  low: boolean;
  last_cost?: number;
  on_order?: number;
}

export interface Lot {
  id: string;
  ingredient_id: string;
  received_at: string;
  expires_on: string | null;
  qty: number;
  cost: number;
  number?: number;
}

export interface StockMove {
  id: number;
  ingredient_id: string;
  name: string;
  unit: string;
  qty: number;
  cost: number;
  kind: keyof typeof stockKinds;
  actor: string;
  note: string;
  created_at: string;
  order_number?: number;
}

export interface PurchaseLine {
  source?: { label: string; unit: string; factor: number };
  ingredient_id: string;
  quantity: number;
  cost: number;
  expires_on: string | null;
  name?: string;
  unit?: string;
}

export interface Purchase {
  invoice_ref?: string | null;
  invoice_day?: string | null;
  invoice_total?: number | null;
  estimated: boolean;
  suggested_by_shift?: string | null;
  id: string;
  number: number;
  supplier_id: string | null;
  supplier_name: string | null;
  state: 'draft' | 'received' | 'cancelled';
  lines: PurchaseLine[];
  total: number;
  due_on: string | null;
  note: string;
  created_at: string;
  received_at: string | null;
  paid_at: string | null;
  actor: string;
}

export type Inventory = {
  ingredients: Ingredient[];
  suppliers: Supplier[];
  lots: Lot[];
  purchases: Purchase[];
};
