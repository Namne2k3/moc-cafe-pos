import { notify } from '@/shared/lib/notify';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

export function QR({ value, label, size = 205 }: { value: string; label: string; size?: number }) {
  const [src, set] = useState<string>();
  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(value, {
      errorCorrectionLevel: 'M',
      width: Math.max(size * 3, 512),
      margin: 3,
      color: { dark: '#09271eff', light: '#ffffffff' },
    })
      .then((url) => {
        if (alive) set(url);
      })
      .catch(() => notify('Không tạo được mã QR.', 'error'));
    return () => {
      alive = false;
    };
  }, [value, size]);
  return src ? (
    <img className="qr-image" alt={label} src={src} width={size} height={size} />
  ) : (
    <div style={{ width: size, height: size }} />
  );
}
