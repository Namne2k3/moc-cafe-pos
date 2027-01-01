import { type Shop } from '#shared/model';
import { money } from '@/shared/lib/format';
import { QR } from '@/shared/ui/QR';
import { Chip } from '@/shared/ui/Status';
import { Banks, QRPay } from 'vietnam-qr-pay';

export function BankQR({
  bank,
  amount,
  reference,
  automatic,
}: {
  bank: Pick<Shop, 'bank_bin' | 'bank_account' | 'bank_owner'>;
  amount: number;
  reference: string;
  automatic: boolean;
}) {
  if (!bank.bank_account || !bank.bank_bin) return null;
  const content = QRPay.initVietQR({
    bankBin: bank.bank_bin,
    bankNumber: bank.bank_account,
    amount: String(amount),
    purpose: reference,
  }).build();
  const bankName = Banks.find((b) => b.bin === bank.bank_bin)?.shortName;
  return (
    <div className="qr-bank">
      <div className="qr-block">
        <QR value={content} label="VietQR thanh toán" size={195} />
      </div>
      <strong>{bank.bank_owner}</strong>
      <div>
        {bankName} · {bank.bank_account}
      </div>
      <div className="qr-amount">{money(amount)}</div>
      <div>
        Nội dung <b>{reference}</b>
      </div>
      <Chip dot tone={automatic ? 'blue' : 'amber'}>
        {automatic ? 'Đang chờ ngân hàng xác nhận' : 'Cần nhân viên xác nhận'}
      </Chip>
    </div>
  );
}
