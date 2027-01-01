import type { Status } from '#shared/model';
import { authApi } from '@/features/auth/api/auth.api';
import { refreshSession, resetPrivateData } from '@/shared/api/query-client';
import { useAction } from '@/shared/hooks/useAction';
import { Button } from '@/shared/ui/Button';
import { CheckBox, Input } from '@/shared/ui/Fields';
import { Form } from '@/shared/ui/Form';
import { Logo } from '@/shared/ui/Logo';
import { PasswordField } from '@/shared/ui/PasswordField';
import { ArrowRight, Leaf, LockKeyhole } from 'lucide-react';
import { useState } from 'react';
import { logout } from '../api/logout';
import { EmailSetup } from '../components/EmailSetup';
import { ChangePassword } from '../components/ChangePassword';

export function Login({
  session,
  invite,
  clearInvite,
}: {
  session: Status;
  invite?: string;
  clearInvite: () => void;
}) {
  const [username, setName] = useState('');
  const [password, setPass] = useState('');
  const { run, busy } = useAction();
  const forced = session.user?.must_change;
  const [recovery, setRecovery] = useState(false);
  const [remember, setRemember] = useState(false);
  const back = () => {
    clearInvite();
    setRecovery(false);
  };
  const submit = async (demo = false) => {
    const user = demo
      ? await run(authApi.demo, {})
      : await run(authApi.login, { username, password, remember });
    if (user) {
      resetPrivateData();
      sessionStorage.removeItem('moc-logout');
      localStorage.setItem('moc-auth', String(Date.now()));
      await refreshSession();
    }
  };
  return (
    <main className="login">
      <section className="login-photo">
        <Logo />
        <div className="photo-caption">
          <span className="decor-line" />
          CÀ PHÊ VIỆT NAM
        </div>
      </section>
      <section className="login-right">
        <div className="login-box">
          <div className="mobile-logo">
            <Logo />
          </div>
          <div className="login-glyph">
            <Leaf size={26} />
          </div>
          <h1>
            {forced
              ? 'Đặt mật khẩu mới'
              : invite
                ? 'Kích hoạt tài khoản'
                : recovery
                  ? 'Quên mật khẩu'
                  : 'Đăng nhập'}
          </h1>
          <p className="muted">
            {session.name} <span>·</span> Hệ thống quản lý quán
          </p>
          {forced ? (
            <>
              {session.user?.email || session.mode === 'demo' ? (
                <ChangePassword forced onClose={() => {}} />
              ) : (
                <EmailSetup bind />
              )}
              <Button variant="ghost" wide onClick={() => void logout()}>
                Đăng xuất
              </Button>
            </>
          ) : invite || recovery ? (
            <EmailSetup invite={invite} back={back} onDone={back} />
          ) : (
            <Form submit={() => void submit()}>
              <Input
                label="Email hoặc tên đăng nhập"
                autoComplete="username"
                placeholder="Email hoặc tên đăng nhập"
                maxLength={254}
                value={username}
                required
                onValue={setName}
              />
              <PasswordField
                label="Mật khẩu"
                autoComplete="current-password"
                value={password}
                onChange={setPass}
              />
              <div className="auth-options">
                <CheckBox checked={remember} onValue={setRemember}>
                  Ghi nhớ đăng nhập
                </CheckBox>
                {session.mode !== 'demo' && (
                  <Button
                    variant="ghost"
                    disabled={busy}
                    onClick={() => {
                      setPass('');
                      setRecovery(true);
                    }}
                  >
                    Quên mật khẩu?
                  </Button>
                )}
              </div>
              <Button type="submit" variant="green" busy={busy} size="lg">
                Đăng nhập <ArrowRight size={19} />
              </Button>
              {session.mode === 'demo' && (
                <Button variant="tinted" busy={busy} onClick={() => void submit(true)}>
                  Vào quán mẫu
                </Button>
              )}
            </Form>
          )}
          <div className="login-help">
            <LockKeyhole size={15} />
            Tài khoản do chủ quán cấp
          </div>
        </div>
      </section>
    </main>
  );
}
