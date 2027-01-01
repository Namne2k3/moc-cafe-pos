import type { Shift } from './finance';
import type { ServiceRequest } from './orders';

export interface Shop {
  name: string;
  address: string;
  phone: string;
  tax_code: string;
  footer: string;
  earn_every: number;
  point_value: number;
  qr_mode: 'off' | 'review' | 'auto';
  bank_bin: string;
  bank_account: string;
  bank_owner: string;
  low_days: number;
  booking_enabled: boolean;
  booking_open: number;
  booking_close: number;
  booking_duration: number;
  auto_restock: boolean;
  print_kitchen: boolean;
  print_receipt: boolean;
  invoice_enabled: boolean;
}

export interface Table {
  id: string;
  name: string;
  area: string;
  seats: number;
  active: boolean;
  token?: string;
}

export interface Context {
  shop: Shop;
  shift: Shift | null;
  clock_in: string | null;
  requests: ServiceRequest[];
  request_count: number;
  active_orders: number;
  pending: number;
  kitchen: number;
  low: number;
  expiring: number;
  failed: number;
  unmatched: number;
  due: number;
  tasks: number;
  sepay: boolean;
  invoices: boolean;
  printing: boolean;
  outputs: { kitchen: string; receipt: string; invoice: string; paper: 58 | 80 };
  redis: boolean;
  last_backup?: string | null;
  backup_error?: string | null;
}

export interface Audit {
  id: number;
  actor_name: string;
  action: string;
  entity: string;
  detail: Record<string, unknown>;
  created_at: string;
}
