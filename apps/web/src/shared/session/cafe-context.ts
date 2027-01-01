import type { Context, Status, User } from '#shared/model';
import { createContext, useContext } from 'react';

export type Workspace = Context & {
  user: User;
  session: Status;
  manage: boolean;
  till: boolean;
  owner: boolean;
  sales: boolean;
  openShift: () => void;
  changePassword: () => void;
};

export const Cafe = createContext<Workspace | null>(null);

export function useCafe() {
  const context = useContext(Cafe);
  if (!context) throw Error('Chưa đăng nhập.');
  return context;
}
