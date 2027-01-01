import { managerRoles, salesRoles, tillRoles, type Status, type User } from '#shared/model';
import { AppRoutes } from '@/app/router/AppRoutes';
import { pages } from '@/app/router/navigation';
import { EmailSetup } from '@/features/auth/components/EmailSetup';
import { ChangePassword } from '@/features/auth/components/ChangePassword';
import { useShopContext } from '@/features/auth/hooks/useAuthQueries';
import { OpenShift } from '@/features/shifts/components/OpenShift';
import { useServiceAlerts } from '@/features/tables/hooks/useServiceAlerts';
import { useRealtime } from '@/shared/hooks/useRealtime';
import { initials } from '@/shared/lib/format';
import { Cafe } from '@/shared/session/cafe-context';
import { IconButton } from '@/shared/ui/Button';
import { Loading } from '@/shared/ui/Feedback';
import { Modal } from '@/shared/ui/Modal';
import { Bell, ChevronDown, CloudOff, Menu, PanelLeft, Search, Store } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { MaintenanceNotice } from './MaintenanceNotice';
import { Alerts } from './Alerts';
import { Finder } from './Finder';
import { Profile } from './Profile';
import { ShopDetails } from './ShopDetails';
import { SideMenu } from './SideMenu';

import type { Overlay } from './overlay';

export function Shell({ session, user }: { session: Status; user: User }) {
  const { data, error } = useShopContext();
  const lost = useRealtime();
  useServiceAlerts(data);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [menu, setMenu] = useState(false);
  const [small, compact] = useState(localStorage.getItem('moc-compact') === '1');
  const location = useLocation(),
    navigate = useNavigate();
  const allowed = pages.filter((p) => !p.roles || p.roles.includes(user.role));
  const page = allowed.find((p) => p.path === location.pathname);
  const manage = managerRoles.includes(user.role),
    till = tillRoles.includes(user.role),
    sales = salesRoles.includes(user.role);
  const close = () => setOverlay(null);
  useEffect(() => {
    setMenu(false);
    close();
    window.scrollTo(0, 0);
    document.title = (page?.title || 'Quản lý') + ' · ' + session.name;
  }, [location.pathname, session.name, page?.title]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(false);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (!document.querySelector('dialog[open]')) setOverlay('search');
      }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);
  if (!data) return <Loading error={error} />;
  const alerts =
    data.pending +
    data.request_count +
    data.low +
    data.expiring +
    data.due +
    data.failed +
    data.unmatched +
    (data.backup_error ? 1 : 0);
  return (
    <Cafe.Provider
      value={{
        ...data,
        session,
        user,
        manage,
        till,
        sales,
        owner: user.role === 'owner',
        changePassword: () => setOverlay('password'),
        openShift: () => setOverlay('shift'),
      }}
    >
      <div className={'workspace' + (small ? ' compact-nav' : '') + (menu ? ' mobile-open' : '')}>
        {menu && (
          <button
            aria-label="Đóng thanh điều hướng"
            className="nav-scrim"
            onClick={() => setMenu(false)}
          />
        )}
        <SideMenu user={user} setMenu={setMenu} allowed={allowed} data={data} setOverlay={setOverlay} />
        <div className="workspace-body">
          <header className="top-bar">
            <IconButton
              label="Mở menu"
              className="menu-mobile"
              icon={Menu}
              onClick={() => setMenu(true)}
            />
            <IconButton
              label={small ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
              className="menu-desktop"
              icon={PanelLeft}
              onClick={() => {
                localStorage.setItem('moc-compact', small ? '0' : '1');
                compact(!small);
              }}
            />
            <i className="rule-v" />
            <button className="shop-name" onClick={() => setOverlay('shop')}>
              <Store size={18} />
              <strong>{data.shop.name}</strong>
              <ChevronDown size={15} />
            </button>
            {session.mode === 'demo' && <span className="demo-label">Quán mẫu</span>}
            <div className="top-tools">
              <button
                className="quick-find"
                title="Tìm nhanh"
                aria-label="Tìm nhanh"
                onClick={() => setOverlay('search')}
              >
                <Search size={17} />
                <span>Tìm nhanh</span>
                <kbd>Ctrl K</kbd>
              </button>
              <button
                className={'shift-link ' + (data.shift ? 'is-open' : '')}
                onClick={() => (data.shift || !till ? navigate('/ca') : setOverlay('shift'))}
              >
                <i />
                {data.shift ? 'Ca đang mở' : till ? 'Mở ca' : 'Chưa mở ca'}
              </button>
              <i className="rule-v" />
              <button
                className="bell"
                aria-label="Thông báo"
                title="Thông báo"
                onClick={() => setOverlay('alerts')}
              >
                <Bell size={21} />
                {!!alerts && <i />}
              </button>
              <button className="mini-profile" aria-label="Hồ sơ" onClick={() => setOverlay('profile')}>
                <span className="initials">{initials(user.name)}</span>
              </button>
            </div>
          </header>
          {session.maintenanceAt && (
            <MaintenanceNotice key={session.maintenanceAt} at={session.maintenanceAt} />
          )}
          {(lost || error) && (
            <div className="network">
              <CloudOff size={18} />
              Kết nối gián đoạn. Hệ thống đang thử kết nối lại.
            </div>
          )}
          <main className={'main-area ' + (page?.path === '/ban-hang' ? 'pos-main' : '')}>
            <AppRoutes />
          </main>
        </div>
        {overlay === 'search' && <Finder onClose={close} />}
        {overlay === 'profile' && <Profile onClose={close} />}
        {overlay === 'shift' && till && <OpenShift onClose={close} />}
        {overlay === 'password' && (
          <Modal
            size="sm"
            title={
              user.email || !session.mailEnabled ? 'Đổi mật khẩu' : 'Xác minh email và đặt mật khẩu'
            }
            onClose={close}
          >
            {!user.email && session.mailEnabled ? (
              <EmailSetup bind onDone={close} />
            ) : (
              <ChangePassword onClose={close} />
            )}
          </Modal>
        )}
        {overlay === 'shop' && (
          <ShopDetails data={data} close={close} session={session} manage={manage} />
        )}
        {overlay === 'alerts' && <Alerts onClose={close} />}
      </div>
    </Cafe.Provider>
  );
}
