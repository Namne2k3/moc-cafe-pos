import type { Payment } from './finance';
import type { Shop } from './shop';

export const states = {
  pending: 'Chờ duyệt',
  queued: 'Chờ pha',
  making: 'Đang pha',
  ready: 'Đã pha xong',
  served: 'Đã phục vụ',
  cancelled: 'Đã hủy',
};

export const paymentLabels = {
  unpaid: 'Chưa thanh toán',
  paid: 'Đã thanh toán',
  refunded: 'Đã hoàn tiền',
};

export const services = { table: 'Tại quán', takeaway: 'Mang đi', delivery: 'Giao hàng' };

export interface CartLine {
  product_id: string;
  variant: string;
  extras?: string[];
  qty: number;
  note: string;
}

export interface Line extends CartLine {
  price: number;
  name: string;
  photo: string;
}

export interface Buyer {
  type?: 'personal' | 'company';
  name: string;
  tax_code: string;
  address: string;
  email: string;
}

export interface Order {
  id: string;
  number: number;
  reference: string;
  shift_id: string;
  source: 'pos' | 'qr';
  service: keyof typeof services;
  table_id: string | null;
  table_name: string;
  created_by: string | null;
  creator: string;
  customer_id: string | null;
  customer_name?: string;
  guest: string;
  note: string;
  items: Line[];
  subtotal: number;
  promo_code: string;
  discount: number;
  points_used: number;
  points_earned: number;
  total: number;
  cost?: number;
  state: keyof typeof states;
  payment: keyof typeof paymentLabels;
  created_at: string;
  accepted_at: string | null;
  started_at: string | null;
  ready_at: string | null;
  served_at: string | null;
  paid_at: string | null;
  refunded_at: string | null;
  cancelled_at: string | null;
  reason: string;
  stock_returned: boolean;
  buyer: Buyer | null;
  payments: Payment[];
}

export const serviceKinds = { help: 'Gọi nhân viên', bill: 'Nhờ tính tiền' } as const;

export type ServiceKind = keyof typeof serviceKinds;

export interface ServiceRequest {
  id: string;
  order_id: string;
  number: number;
  table_id: string;
  table_name: string;
  kind: ServiceKind;
  created_at: string;
}

export interface GuestTicket {
  can_request: boolean;
  waiting: ServiceKind[];
  number: number;
  state: Order['state'];
  payment: Order['payment'];
  total: number;
  items: Line[];
  created_at: string;
  reference: string;
  note: string;
  shop: string;
  table_name: string;
  bank?: Pick<Shop, 'bank_bin' | 'bank_account' | 'bank_owner'>;
  auto_payment: boolean;
}

export type TicketPage = { orders: Order[]; total: number };

export const isActive = (o: Pick<Order, 'state' | 'payment'>) =>
  o.state !== 'cancelled' && !(o.state === 'served' && o.payment !== 'unpaid');

export const kitchenStates: Order['state'][] = ['queued', 'making', 'ready'];
