import { roles, type Role, type Staff } from '#shared/model';
import { authApi } from '@/features/auth/api/auth.api';
import { Button } from '@/shared/ui/Button';
import { notify } from '@/shared/lib/notify';
import { teamApi } from '@/features/team/api/team.api';
import { useAction } from '@/shared/hooks/useAction';
import { useCafe } from '@/shared/session/cafe-context';
import { Banner } from '@/shared/ui/Feedback';
import { CheckBox, Input, NumberField, Select } from '@/shared/ui/Fields';
import { Form, FormActions } from '@/shared/ui/Form';
import { Modal } from '@/shared/ui/Modal';
import { PasswordField } from '@/shared/ui/PasswordField';
import { type Close } from '@/shared/ui/types';
import { useState } from 'react';

export function StaffForm({ staff: s, onClose }: { staff?: Staff } & Close) {
  const { user, session } = useCafe();
  const mine = user.id === s?.id;
  const [form, set] = useState({
    username: s?.username || '',
    name: s?.name || '',
    role: s?.role || ('cashier' as Role),
    hourly_rate: s?.hourly_rate ?? 25000,
    active: s?.active ?? true,
  });
  const [reset, enable] = useState(!s),
    [password, setPass] = useState('');
  const { run, busy } = useAction();
  const [email, setEmail] = useState('');
  const [link, setLink] = useState('');
  const [created, setCreated] = useState<string>();
  const demo = session.mode === 'demo';
  async function invite(id: string) {
    const result = await run(authApi.invite, { id });
    if (result)
      setLink(
        new URL(
          '/#invite=' + result.invite,
          session.public_url.startsWith('https://') ? session.public_url : location.origin,
        ).href,
      );
  }
  async function save() {
    const saved = await run(
      teamApi.staff,
      { id: s?.id, ...form, ...(demo && reset ? { password } : {}), ...(email ? { email } : {}) },
      'Đã lưu nhân viên',
    );
    if (!saved) return;
    if (!demo && form.active && (!s || s.pending)) {
      setCreated(saved.id);
      await invite(saved.id);
    } else onClose();
  }
  if (created)
    return (
      <Modal title="Mời nhân viên" onClose={onClose} size="sm">
        <div className="stack">
          <Banner tone="blue">
            Gửi riêng liên kết cho nhân viên. Họ cần xác minh email để tự đặt mật khẩu. Lời mời có hiệu
            lực 24 giờ.
          </Banner>
          {link ? (
            <>
              <Input
                label="Liên kết kích hoạt"
                readOnly
                value={link}
                onFocus={(e) => e.currentTarget.select()}
              />
              <Button
                variant="green"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(link);
                    notify('Đã sao chép lời mời.');
                  } catch {
                    notify('Chọn ô liên kết và sao chép thủ công.', 'error');
                  }
                }}
              >
                Sao chép lời mời
              </Button>
            </>
          ) : (
            <Button variant="green" busy={busy} onClick={() => void invite(created)}>
              Tạo liên kết kích hoạt
            </Button>
          )}
          <Button onClick={onClose}>Đóng</Button>
        </div>
      </Modal>
    );
  return (
    <Modal title={s ? 'Hồ sơ nhân viên' : 'Tạo tài khoản nhân viên'} onClose={onClose}>
      <Form submit={save}>
        <div className="grid2">
          <Input
            label="Họ và tên"
            value={form.name}
            required
            maxLength={100}
            autoFocus
            onValue={(name) => set({ ...form, name })}
          />
          <Input
            label="Tên đăng nhập"
            value={form.username}
            minLength={3}
            maxLength={40}
            required
            readOnly={mine}
            autoComplete="off"
            onValue={(username) => set({ ...form, username })}
          />
          <Select
            label="Vai trò"
            value={form.role}
            disabled={mine}
            onValue={(v) => set({ ...form, role: v as Role })}
          >
            {Object.entries(roles)
              .filter(([k]) => mine || k !== 'owner')
              .map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
          </Select>
          <NumberField
            label="Lương mỗi giờ (₫)"
            value={form.hourly_rate}
            max={10000000}
            onValue={(hourly_rate) => set({ ...form, hourly_rate })}
          />
        </div>
        {!demo && (!s || s.pending) && (
          <>
            <Input
              type="email"
              label={s ? 'Thay email nhận mã (nếu cần)' : 'Email nhận mã xác minh'}
              autoComplete="off"
              value={email}
              onValue={setEmail}
              required={!s}
              maxLength={254}
            />
            <Banner tone="blue">
              {s
                ? 'Lưu thay đổi sẽ tạo một liên kết mới và hủy liên kết cũ.'
                : 'Sau khi lưu, hãy sao chép liên kết kích hoạt và gửi riêng cho nhân viên.'}
            </Banner>
          </>
        )}
        {!mine && s && (
          <>
            <CheckBox checked={form.active} onValue={(active) => set({ ...form, active })}>
              Cho phép đăng nhập
            </CheckBox>
            {demo && (
              <CheckBox checked={reset} onValue={enable}>
                Cấp lại mật khẩu và đăng xuất các thiết bị
              </CheckBox>
            )}
          </>
        )}
        {demo && reset && (
          <>
            <PasswordField label="Mật khẩu tạm" value={password} onChange={setPass} />
            <Banner tone="blue">Nhân viên cần đặt mật khẩu mới trong lần đăng nhập đầu tiên.</Banner>
          </>
        )}
        <FormActions label="Lưu nhân viên" busy={busy} onClose={onClose} />
      </Form>
    </Modal>
  );
}
