import type { Order } from './orders';

export interface Summary {
  sales: number;
  refunds: number;
  gross: number;
  discounts: number;
  net: number;
  orders: number;
  avg: number;
  units: number;
  customers: number;
  cogs: number;
  expenses: number;
  loss: number;
  income: number;
  profit: number;
  cash: number;
  transfer: number;
  card: number;
  refund_count: number;
}

export interface Report {
  start: string;
  end: string;
  previous_start: string;
  previous_end: string;
  current: Summary;
  previous: Summary;
  series: { bucket: string; net: number; comparison: number; orders: number; profit: number }[];
  top: { name: string; qty: number; amount: number; photo: string }[];
  channels: { service: Order['service']; amount: number; orders: number }[];
  categories: { category: string; amount: number }[];
  staff: { name: string; count: number; amount: number }[];
  daily: {
    day: string;
    orders: number;
    sales: number;
    refunds: number;
    net: number;
    expenses: number;
    cogs: number;
    loss: number;
    income: number;
    profit: number;
  }[];
}
