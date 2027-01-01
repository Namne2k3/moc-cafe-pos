import { useCafe } from '@/shared/session/cafe-context';
import { Loading } from '@/shared/ui/Feedback';
import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { home, pages } from './navigation';

const Dashboard = lazy(() => import('@/features/dashboard/pages/DashboardPage'));

const Pos = lazy(() => import('@/features/pos/pages/PosPage'));

const Orders = lazy(() => import('@/features/orders/pages/OrdersPage'));

const Kitchen = lazy(() => import('@/features/kitchen/pages/KitchenPage'));

const Tables = lazy(() => import('@/features/tables/pages/TablesPage'));

const Shifts = lazy(() => import('@/features/shifts/pages/ShiftsPage'));

const Menu = lazy(() => import('@/features/catalog/pages/MenuPage'));

const Inventory = lazy(() => import('@/features/inventory/pages/InventoryPage'));

const Customers = lazy(() => import('@/features/customers/pages/CustomersPage'));

const Team = lazy(() => import('@/features/team/pages/TeamPage'));

const Finance = lazy(() => import('@/features/finance/pages/FinancePage'));

const Settings = lazy(() => import('@/features/settings/pages/SettingsPage'));

const components: Record<string, React.ReactNode> = {
  '/': <Dashboard />,
  '/ban-hang': <Pos />,
  '/don-hang': <Orders />,
  '/pha-che': <Kitchen />,
  '/ban': <Tables />,
  '/ca': <Shifts />,
  '/thuc-don': <Menu />,
  '/kho': <Inventory />,
  '/khach-hang': <Customers />,
  '/nhan-vien': <Team />,
  '/so-quy': <Finance />,
  '/bao-cao': <Dashboard full />,
  '/cai-dat': <Settings />,
};

export function AppRoutes() {
  const { user } = useCafe();
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        {pages
          .filter((p) => !p.roles || p.roles.includes(user.role))
          .map((p) => (
            <Route key={p.path} path={p.path} element={components[p.path]} />
          ))}
        <Route path="*" element={<Navigate replace to={home(user.role)} />} />
      </Routes>
    </Suspense>
  );
}
