import {
  managerRoles as managers,
  salesRoles as sales,
  tillRoles as till,
  type Context,
  type Role,
} from '#shared/model';
import {
  Armchair,
  BookOpenCheck,
  ChartColumnIncreasing,
  ClipboardList,
  Coffee,
  ContactRound,
  LayoutDashboard,
  Package,
  ReceiptText,
  Settings2,
  Store,
  UsersRound,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

export type Page = {
  path: string;
  title: string;
  icon: LucideIcon;
  group: string;
  roles?: Role[];
  count?: keyof Context;
};

const work = 'Vận hành',
  admin = 'Quản lý',
  system = 'Hệ thống';

export const pages: Page[] = [
  { path: '/', title: 'Tổng quan', icon: LayoutDashboard, group: work, roles: managers },
  { path: '/ban-hang', title: 'Bán hàng', icon: Store, group: work, roles: sales },
  { path: '/don-hang', title: 'Đơn hàng', icon: ReceiptText, group: work, count: 'active_orders' },
  { path: '/pha-che', title: 'Pha chế', icon: Coffee, group: work, count: 'kitchen' },
  {
    path: '/ban',
    title: 'Bàn & đặt chỗ',
    icon: Armchair,
    group: work,
    roles: sales,
    count: 'request_count',
  },
  { path: '/ca', title: 'Ca làm việc', icon: ClipboardList, group: work },
  { path: '/thuc-don', title: 'Thực đơn', icon: BookOpenCheck, group: admin, roles: managers },
  { path: '/kho', title: 'Kho hàng', icon: Package, group: admin, roles: managers, count: 'low' },
  { path: '/khach-hang', title: 'Khách hàng', icon: ContactRound, group: admin, roles: till },
  { path: '/nhan-vien', title: 'Nhân viên', icon: UsersRound, group: admin },
  { path: '/so-quy', title: 'Sổ quỹ', icon: Wallet, group: admin, roles: till },
  { path: '/bao-cao', title: 'Báo cáo', icon: ChartColumnIncreasing, group: admin, roles: managers },
  { path: '/cai-dat', title: 'Cài đặt', icon: Settings2, group: system, roles: managers },
];

export function home(role: Role) {
  return role === 'barista' ? '/pha-che' : managers.includes(role) ? '/' : '/ban-hang';
}
