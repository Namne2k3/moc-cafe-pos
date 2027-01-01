import { roles } from '#shared/model';
import { logout } from '@/features/auth/api/logout';
import { teamApi } from '@/features/team/api/team.api';
import { useAction } from '@/shared/hooks/useAction';
import { time } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { type Close } from '@/shared/ui/types';
import { Clock3, KeyRound, LogOut, UsersRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export function Profile({ onClose }: Close) {
  const { user, session, clock_in, changePassword } = useCafe();
  const navigate = useNavigate();
  const { run, busy } = useAction();
  return (
    <Modal title={user.name} sub={roles[user.role] + ' · @' + user.username} onClose={onClose} size="sm">
      <div className="stack">
        {user.email && (
          <p className="muted" style={{ overflowWrap: 'anywhere' }}>
            {user.email}
          </p>
        )}
        <Button
          variant="tinted"
          icon={Clock3}
          busy={busy}
          onClick={() =>
            void run(
              teamApi.clock,
              { action: clock_in ? 'out' : 'in' },
              clock_in ? 'Đã chấm công ra' : 'Đã chấm công vào',
            )
          }
        >
          {clock_in ? 'Chấm công ra · Vào lúc ' + time(clock_in) : 'Chấm công vào'}
        </Button>
        <div className="link-list">
          <button
            onClick={() => {
              onClose();
              navigate('/nhan-vien');
            }}
          >
            <UsersRound size={19} />
            Lịch làm & bảng công
          </button>
          <button onClick={changePassword}>
            <KeyRound size={19} />
            {user.email || !session.mailEnabled ? 'Đổi mật khẩu' : 'Xác minh email và đặt mật khẩu'}
          </button>
          <button className="red-text" onClick={() => void logout()}>
            <LogOut size={19} />
            Đăng xuất
          </button>
        </div>
      </div>
    </Modal>
  );
}
