import { authApi } from '@/features/auth/api/auth.api';
import { refreshSession } from '@/shared/api/query-client';
import { useAction } from '@/shared/hooks/useAction';
import { Button } from '@/shared/ui/Button';
import { Banner } from '@/shared/ui/Feedback';
import { Form } from '@/shared/ui/Form';
import { PasswordField } from '@/shared/ui/PasswordField';
import { type Close } from '@/shared/ui/types';
import { KeyRound } from 'lucide-react';
import { useState } from 'react';

export function ChangePassword({ onClose, forced = false }: Close & { forced?: boolean }) {
  const [old, setOld] = useState(''),
    [pass, setPass] = useState(''),
    [repeat, setRepeat] = useState('');
  const { run, busy } = useAction();
  async function submit() {
    if (pass !== repeat) return;
    if (await run(authApi.password, { current: old, password: pass }, 'Đã đổi mật khẩu')) {
      await refreshSession();
      onClose();
    }
  }
  return (
    <Form submit={submit}>
      {forced && (
        <Banner tone="blue">Đặt mật khẩu cá nhân để bảo vệ tài khoản trước khi sử dụng.</Banner>
      )}
      <PasswordField
        label={forced ? 'Mật khẩu tạm' : 'Mật khẩu hiện tại'}
        value={old}
        onChange={setOld}
        autoComplete="current-password"
      />
      <PasswordField label="Mật khẩu mới" value={pass} onChange={setPass} />
      <PasswordField label="Xác nhận mật khẩu mới" value={repeat} onChange={setRepeat} />
      {!!repeat && pass !== repeat && <span className="error-text">Mật khẩu xác nhận chưa khớp.</span>}
      <Button
        variant="green"
        busy={busy}
        disabled={!pass || pass !== repeat}
        type="submit"
        icon={KeyRound}
      >
        Đổi mật khẩu
      </Button>
    </Form>
  );
}
