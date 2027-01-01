export const methods = { cash: 'Tiền mặt', transfer: 'Chuyển khoản', card: 'Thẻ' };

export type Method = keyof typeof methods;

export interface Payment {
  method: Method;
  amount: number;
  tendered?: number | null;
  created_at?: string;
  external_id?: string | null;
}

export const periods = { open: 'Mở ca', mid: 'Trong ca', close: 'Cuối ca' };

export const entryKinds = {
  expense: 'Chi phí',
  income: 'Thu khác',
  deposit: 'Nộp quỹ',
  withdraw: 'Rút quỹ',
  purchase: 'Nhập kho',
};

export interface Shift {
  id: string;
  opened_at: string;
  closed_at: string | null;
  opener: string;
  closer?: string;
  opening_cash: number;
  expected_cash: number;
  counted_cash: number | null;
  note: string;
  cash: number;
  transfer: number;
  card: number;
  expenses: number;
  inflow: number;
  outflow: number;
  tickets: number;
  open_orders: number;
}

export interface Routine {
  id: string;
  name: string;
  active: boolean;
  period: keyof typeof periods;
  checked_at: string | null;
  actor: string | null;
}

export interface Entry {
  id: string;
  actor: string;
  kind: keyof typeof entryKinds;
  category: string;
  note: string;
  method: Method;
  amount: number;
  created_at: string;
}

export interface ExpenseRule {
  id: string;
  label: string;
  category: string;
  amount: number;
  due_day: number;
  starts_on: string;
  active: boolean;
}

export interface Bill {
  id: string;
  label: string;
  category: string;
  amount: number;
  due_on: string;
  paid_at: string | null;
}

export interface BankEvent {
  external_id: string;
  amount: number;
  reference: string;
  number?: number;
  state: 'matched' | 'unmatched' | 'resolved';
  note: string;
  created_at: string;
}

export type Ledger = {
  entries: Entry[];
  rules: ExpenseRule[];
  bills: Bill[];
  bank: BankEvent[];
  payments: (Payment & { id: string; number: number; actor: string; created_at: string })[];
};
