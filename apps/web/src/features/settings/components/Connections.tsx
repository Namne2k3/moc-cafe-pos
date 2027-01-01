import { fullDate, time } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { Banner } from '@/shared/ui/Feedback';
import { Input } from '@/shared/ui/Fields';
import { Panel, SummaryRow } from '@/shared/ui/Layout';
import { QR } from '@/shared/ui/QR';
import { Chip } from '@/shared/ui/Status';
import { ExternalLink } from 'lucide-react';

export function Connections() {
  const c = useCafe();
  const base = c.session.public_url;
  return (
    <div className="grid2 align-start">
      <div className="stack">
        <Panel title="Hệ thống tại quán">
          <div className="stack">
            <SummaryRow label="Dữ liệu">
              {c.session.mode === 'demo'
                ? 'Quán mẫu'
                : c.session.mode === 'live'
                  ? 'Quán thật'
                  : 'Kiểm thử'}
            </SummaryRow>
            <SummaryRow label="Địa chỉ truy cập">{base}</SummaryRow>
            <SummaryRow label="Múi giờ">Việt Nam · UTC+7</SummaryRow>
            <SummaryRow label="PostgreSQL">
              <Chip tone="green" dot>
                Đã kết nối
              </Chip>
            </SummaryRow>
            <SummaryRow label="Redis">
              <Chip dot tone={c.redis ? 'green' : 'amber'}>
                {c.redis ? 'Đã kết nối' : 'Tạm gián đoạn'}
              </Chip>
            </SummaryRow>
            <SummaryRow label="Sao lưu gần nhất">
              {c.last_backup ? fullDate(c.last_backup) + ' · ' + time(c.last_backup) : 'Chưa có bản sao'}
            </SummaryRow>
            {!!c.backup_error && <Banner tone="red">{c.backup_error}</Banner>}
            {c.session.mode === 'demo' && (
              <Banner tone="blue">
                Quán mẫu tách khỏi dữ liệu thật. Sao lưu tự động chỉ chạy trên quán thật.
              </Banner>
            )}
          </div>
        </Panel>
        <Panel title="Máy in & hóa đơn">
          <div className="stack">
            <SummaryRow label="Phiếu pha chế">{c.outputs.kitchen || 'Chưa cấu hình'}</SummaryRow>
            <SummaryRow label="Phiếu thanh toán">{c.outputs.receipt || 'Chưa cấu hình'}</SummaryRow>
            <SummaryRow label="Khổ phiếu PDF">{c.outputs.paper} mm</SummaryRow>
            <SummaryRow label="Hóa đơn điện tử">
              <Chip tone={c.invoices ? 'green' : 'gray'}>{c.outputs.invoice || 'Chưa cấu hình'}</Chip>
            </SummaryRow>
            <p className="muted">
              Máy chủ hỗ trợ hàng đợi CUPS, SePay eInvoice cho hóa đơn bán hàng mẫu 2 và cầu nối HTTP
              riêng. Kiểm thử với nhà cung cấp trước khi bật tại mục Quán.
            </p>
          </div>
        </Panel>
      </div>
      <div className="stack">
        <Panel
          title="Đối soát chuyển khoản"
          extra={
            <Chip tone={c.sepay ? 'green' : 'gray'}>{c.sepay ? 'Đã cấu hình' : 'Chưa cấu hình'}</Chip>
          }
        >
          <div className="stack">
            <p>
              Thiết lập tài khoản nhận tiền tại mục Quán. Khai báo khóa HMAC trong SEPAY_SECRET trên máy
              chủ.
            </p>
            <Input
              label="Đường dẫn webhook SePay"
              readOnly
              value={base + '/api/webhooks/sepay'}
              onFocus={(e) => e.target.select()}
            />
            <p className="sub">
              Chọn sự kiện tiền vào, JSON và HMAC-SHA256. Mã chuyển khoản có tiền tố MC. Cần một địa chỉ
              HTTPS mà SePay truy cập được.
            </p>
            <a
              className="text-link"
              href="https://developer.sepay.vn/vi/sepay-webhooks/tao-webhook"
              target="_blank"
              rel="noreferrer"
            >
              Tài liệu SePay <ExternalLink size={15} />
            </a>
          </div>
        </Panel>
        {c.shop.booking_enabled && (
          <Panel title="Đặt bàn trực tuyến">
            <div className="stack">
              <Input
                label="Liên kết đặt bàn"
                value={base + '/dat-ban'}
                readOnly
                onFocus={(e) => e.target.select()}
              />
              <div className="row-flex">
                <QR value={base + '/dat-ban'} size={138} label="QR đặt bàn" />
                <a
                  href={base + '/dat-ban'}
                  className="text-link"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Mở trang đặt bàn <ExternalLink size={15} />
                </a>
              </div>
              {['localhost', '127.0.0.1', '[::1]'].includes(new URL(base).hostname) && (
                <Banner>
                  Liên kết hiện chỉ hoạt động trên máy này. Hãy đặt PUBLIC_URL trước khi chia sẻ.
                </Banner>
              )}
            </div>
          </Panel>
        )}
        <Panel title="QR tại bàn">
          <p>
            Tạo và in mã trong Bàn & đặt chỗ. Địa chỉ của máy chủ phải truy cập được từ mạng của khách.
          </p>
          <div className="sub">
            Đường dẫn QR lấy từ PUBLIC_URL. Mã cũ mất hiệu lực sau khi đổi mã bàn.
          </div>
        </Panel>
      </div>
    </div>
  );
}
