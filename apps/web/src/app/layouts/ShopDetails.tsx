import { type Context, type Status } from '#shared/model';

import { time } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { Banner } from '@/shared/ui/Feedback';
import { Modal } from '@/shared/ui/Modal';
import { Chip } from '@/shared/ui/Status';
import { Settings2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

type Props = { data: Context; close: () => void; session: Status; manage: boolean };

export function ShopDetails({ data, close, session, manage }: Props) {
  const navigate = useNavigate();
  return (
    <Modal title={data.shop.name} size="sm" onClose={close}>
      <div className="stack">
        <p>
          {data.shop.address || 'Chưa cập nhật địa chỉ'}
          <br />
          {data.shop.phone}
        </p>
        <Chip dot tone={data.shift ? 'green' : 'gray'}>
          {data.shift
            ? 'Mở ca lúc ' + time(data.shift.opened_at) + ' · ' + data.shift.opener
            : 'Chưa mở ca bán hàng'}
        </Chip>
        {session.mode === 'demo' && (
          <Banner tone="blue">
            Bạn đang thao tác trên dữ liệu mẫu. Các thay đổi được lưu riêng với quán thật.
          </Banner>
        )}
        {manage && (
          <Button
            icon={Settings2}
            onClick={() => {
              close();
              navigate('/cai-dat');
            }}
          >
            Cài đặt quán
          </Button>
        )}
      </div>
    </Modal>
  );
}
