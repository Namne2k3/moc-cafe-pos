import { useEffect, useState } from 'react';
import { logout } from '@/features/auth/api/logout';
import { Button } from '@/shared/ui/Button';
import { Shell } from '@/app/layouts/Shell';
import { useStaffSession } from '@/features/auth/hooks/useStaffSession';
import { Login } from '@/features/auth/pages/LoginPage';
import { Loading } from '@/shared/ui/Feedback';

export function StaffApp() {
  const { session, demo, error } = useStaffSession();
  const [invite, clear] = useState(
    () => new URLSearchParams(location.hash.slice(1)).get('invite') ?? undefined,
  );
  useEffect(() => {
    if (invite) history.replaceState(history.state, '', location.pathname + location.search);
  }, [invite]);
  if (!session || demo) return <Loading error={error} />;
  if (invite && session.user)
    return (
      <main className="login-right">
        <div className="login-box">
          <h1>Đang đăng nhập</h1>
          <p>Đăng xuất tài khoản hiện tại trước khi mở lời mời.</p>
          <div className="form-stack">
            <Button variant="green" onClick={() => void logout(invite)}>
              Đăng xuất và kích hoạt
            </Button>
            <Button onClick={() => clear(undefined)}>Giữ phiên hiện tại</Button>
          </div>
        </div>
      </main>
    );
  if (!session.user || session.user.must_change)
    return <Login session={session} invite={invite} clearInvite={() => clear(undefined)} />;
  return <Shell key={session.user.id + session.user.role} session={session} user={session.user} />;
}
