import { type Context, roles, type User } from '#shared/model';

import { type Page, home } from '@/app/router/navigation';

import { initials } from '@/shared/lib/format';
import { IconButton } from '@/shared/ui/Button';
import { Logo } from '@/shared/ui/Logo';
import { ChevronsUpDown, X } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import type { Overlay } from './overlay';

type Props = {
  user: User;
  setMenu: (value: boolean) => void;
  allowed: Page[];
  data: Context;
  setOverlay: (next: Overlay) => void;
};

export function SideMenu({ user, setMenu, allowed, data, setOverlay }: Props) {
  return (
    <aside className="side-nav">
      <div className="side-logo">
        <Link aria-label="Mộc Café" to={home(user.role)}>
          <Logo />
        </Link>
        <IconButton icon={X} label="Đóng menu" onClick={() => setMenu(false)} />
      </div>
      <nav aria-label="Điều hướng chính">
        {[...new Set(allowed.map((p) => p.group))].map((group) => (
          <div key={group} className="nav-section">
            <div className="nav-caption">{group}</div>
            {allowed
              .filter((p) => p.group === group)
              .map((p) => {
                const total = p.count ? Number(data[p.count]) : 0;
                return (
                  <NavLink
                    key={p.path}
                    to={p.path}
                    end
                    aria-label={p.title}
                    title={p.title}
                    onClick={() => setMenu(false)}
                    className={({ isActive }) => 'nav-item-link' + (isActive ? ' current' : '')}
                  >
                    <p.icon size={19} />
                    <span>{p.title}</span>
                    {total > 0 && <b className={p.count === 'low' ? 'warn' : ''}>{total}</b>}
                  </NavLink>
                );
              })}
          </div>
        ))}
      </nav>
      <button className="profile" aria-label="Tài khoản" onClick={() => setOverlay('profile')}>
        <span className="initials">{initials(user.name)}</span>
        <div>
          <strong>{user.name}</strong>
          <small>{roles[user.role]}</small>
        </div>
        <ChevronsUpDown size={17} />
      </button>
    </aside>
  );
}
