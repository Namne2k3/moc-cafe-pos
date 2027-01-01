import { authApi, invitation } from '@/features/auth/api/auth.api';
import { messageFor } from '@/shared/api/error';
import { refreshSession, resetPrivateData } from '@/shared/api/query-client';
import { useAction } from '@/shared/hooks/useAction';
import { notify } from '@/shared/lib/notify';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Fields';
import { Banner } from '@/shared/ui/Feedback';
import { Form } from '@/shared/ui/Form';
import { PasswordField } from '@/shared/ui/PasswordField';
import { useEffect, useState } from 'react';

export function EmailSetup({
  invite,
  bind = false,
  back,
  onDone,
}: {
  invite?: string;
  bind?: boolean;
  back?: () => void;
  onDone?: () => void;
}) {
  const [email, setEmail] = useState(''),
    [name, setName] = useState(''),
    [username, setUsername] = useState('');
  const [password, setPassword] = useState(''),
    [confirm, setConfirm] = useState(''),
    [current, setCurrent] = useState('');
  const [challenge, setChallenge] = useState(''),
    [code, setCode] = useState('');
  const [ready, setReady] = useState(!invite),
    [error, setError] = useState('');
  const [remaining, setRemaining] = useState(0);
  const { run, busy } = useAction();
  const reset = !bind && !invite;
  useEffect(() => {
    if (!invite) return;
    let live = true;
    void invitation(invite)
      .then((info) => {
        if (!live) return;
        setName(info.owner ? '' : info.name);
        setUsername(info.username);
        setReady(true);
      })
      .catch((e) => {
        if (live) setError(messageFor(e));
      });
    return () => {
      live = false;
    };
  }, [invite]);
  useEffect(() => {
    if (!remaining) return;
    const timer = setTimeout(() => setRemaining(remaining - 1), 1000);
    return () => clearTimeout(timer);
  }, [remaining]);
  async function send() {
    const result = bind
      ? await run(authApi.bind, { email, current })
      : await run(
          authApi.email,
          invite ? { purpose: 'activate', email, invite, username, name } : { purpose: 'reset', email },
        );
    if (!result) return;
    setCode('');
    setChallenge(result.challenge);
    setRemaining(60);
  }
  async function submit() {
    if ((!reset || challenge) && password.trim().length < 10) {
      notify('Chọn mật khẩu dài ít nhất 10 ký tự, không tính khoảng trắng ở hai đầu.', 'error');
      return;
    }
    if ((!reset || challenge) && password !== confirm) {
      notify('Hai mật khẩu chưa khớp.', 'error');
      return;
    }
    if (!challenge) return send();
    if (await run(authApi.activate, { challenge, password, code })) {
      if (!bind) resetPrivateData();
      sessionStorage.removeItem('moc-logout');
      localStorage.setItem('moc-auth', String(Date.now()));
      onDone?.();
      await refreshSession();
      notify(invite ? 'Đã kích hoạt tài khoản.' : 'Đã xác minh email và lưu mật khẩu.');
    }
  }
  return (
    <Form submit={() => void submit()}>
      {error ? (
        <Banner tone="blue">{error}</Banner>
      ) : !ready ? (
        <p>Đang kiểm tra lời mời…</p>
      ) : (
        <>
          {!challenge ? (
            <>
              {invite && (
                <>
                  <Input
                    label="Họ và tên"
                    autoComplete="name"
                    required
                    maxLength={100}
                    value={name}
                    onValue={setName}
                  />
                  <Input
                    label="Tên đăng nhập"
                    autoComplete="username"
                    required
                    minLength={3}
                    maxLength={40}
                    value={username}
                    onValue={setUsername}
                    hint="Dùng 3–40 chữ cái không dấu, số, dấu chấm, gạch ngang hoặc gạch dưới."
                  />
                </>
              )}
              {bind && (
                <PasswordField
                  label="Mật khẩu hiện tại"
                  value={current}
                  onChange={setCurrent}
                  autoComplete="current-password"
                />
              )}
              <Input
                label="Email"
                type="email"
                autoComplete="email"
                maxLength={254}
                value={email}
                required
                onValue={setEmail}
                hint={
                  reset
                    ? 'Nhập email đã xác minh để đặt lại mật khẩu.'
                    : invite
                      ? 'Dùng địa chỉ được mời để nhận mã kích hoạt.'
                      : 'Bạn có thể đăng nhập bằng email sau khi xác minh.'
                }
              />
            </>
          ) : (
            <>
              <Banner tone="blue">
                {reset ? 'Nếu email này đã được xác minh, mã sẽ được gửi đến' : 'Đã gửi mã đến'}{' '}
                <strong>{email}</strong>.
              </Banner>
              <Input
                autoFocus
                label="Mã xác minh email"
                autoComplete="one-time-code"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                value={code}
                required
                placeholder="000000"
                onValue={setCode}
                hint="Mã có hiệu lực 10 phút và chỉ dùng một lần."
              />
              <Button variant="ghost" disabled={busy || remaining > 0} onClick={() => void send()}>
                {remaining ? 'Gửi lại sau ' + remaining + ' giây' : 'Gửi lại mã'}
              </Button>
            </>
          )}
          {((!challenge && !reset) || (!!challenge && reset)) && (
            <>
              <PasswordField label="Mật khẩu mới" value={password} onChange={setPassword} />
              <PasswordField label="Nhập lại mật khẩu" value={confirm} onChange={setConfirm} />
              {confirm && password !== confirm && (
                <span role="alert" className="error-text">
                  Mật khẩu xác nhận chưa khớp.
                </span>
              )}
            </>
          )}
          <Button type="submit" variant="green" busy={busy} size="lg">
            {challenge
              ? invite
                ? 'Kích hoạt và đăng nhập'
                : 'Xác minh và lưu mật khẩu'
              : 'Gửi mã xác thực'}
          </Button>
          {challenge && (
            <Button
              disabled={busy}
              variant="ghost"
              onClick={() => {
                setCode('');
                setChallenge('');
              }}
            >
              Sửa thông tin
            </Button>
          )}
        </>
      )}
      {back && (
        <Button variant="ghost" disabled={busy} onClick={back}>
          Quay lại đăng nhập
        </Button>
      )}
    </Form>
  );
}
