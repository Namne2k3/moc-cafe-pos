export interface Customer {
  id: string;
  name: string;
  phone: string;
  birthday: string | null;
  note: string;
  points: number;
  spent: number;
  visits: number;
  last_visit: string | null;
}

export interface Promotion {
  id: string;
  code: string;
  kind: 'amount' | 'percent';
  value: number;
  min_total: number;
  max_discount: number;
  starts_on: string;
  ends_on: string;
  quota: number;
  uses: number;
  active: boolean;
}
