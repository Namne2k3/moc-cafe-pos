import type { Draft } from '@/features/cart/hooks/useCart';
import { Area, Input } from '@/shared/ui/Fields';
import { Form, FormActions } from '@/shared/ui/Form';
import { Modal } from '@/shared/ui/Modal';

type Props = {
  draft: Draft;
  close: () => void;
  update: (data: Partial<Draft>) => void;
  note: string;
  guest: string;
  setGuest: (value: string) => void;
  setNote: (value: string) => void;
};

export function OrderNote({ draft, close, update, note, guest, setGuest, setNote }: Props) {
  return (
    <Modal
      title={draft.service === 'delivery' ? 'Thông tin giao hàng' : 'Ghi chú đơn hàng'}
      onClose={close}
      size="sm"
    >
      <Form
        submit={() => {
          update({ note, guest });
          close();
        }}
      >
        <Input
          label="Tên gọi khách / mã giao hàng"
          placeholder="Ví dụ, Anh Minh"
          maxLength={64}
          value={guest}
          onValue={setGuest}
        />
        <Area
          label={draft.service === 'delivery' ? 'Liên hệ, địa chỉ và ghi chú' : 'Ghi chú cho nhân viên'}
          value={note}
          maxLength={500}
          onValue={setNote}
        />
        <FormActions onClose={close} label="Lưu ghi chú" />
      </Form>
    </Modal>
  );
}
