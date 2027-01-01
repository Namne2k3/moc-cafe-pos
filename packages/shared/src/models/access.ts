export const roles = {
  owner: 'Chủ quán',
  manager: 'Quản lý',
  cashier: 'Thu ngân',
  barista: 'Pha chế',
  server: 'Phục vụ',
} as const;

export type Role = keyof typeof roles;

export const managerRoles: Role[] = ['owner', 'manager'];

export const tillRoles: Role[] = [...managerRoles, 'cashier'];

export const salesRoles: Role[] = [...tillRoles, 'server'];

export const barRoles: Role[] = [...tillRoles, 'barista'];

export interface User {
  id: string;
  name: string;
  username: string;
  role: Role;
  must_change: boolean;
  email?: string | null;
}

export interface Status {
  maintenanceAt?: string;
  mailEnabled?: boolean;
  user: User | null;
  mode: 'demo' | 'live' | 'test';
  name: string;
  public_url: string;
}
