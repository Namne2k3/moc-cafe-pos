export const jobs = {
  invoice: 'Hóa đơn điện tử',
  credit: 'Điều chỉnh hoàn tiền',
  kitchen: 'Phiếu pha chế',
  receipt: 'Phiếu thanh toán',
};

export const jobStates = {
  waiting: 'Chờ phát hành',
  cancelled: 'Đã hủy',
  pending: 'Đang đợi',
  sending: 'Đang gửi',
  done: 'Đã nhận',
  failed: 'Gặp lỗi',
  held: 'Chờ cấu hình',
};

export interface Job {
  id: string;
  kind: keyof typeof jobs;
  number: number;
  state: keyof typeof jobStates;
  attempts: number;
  checks: number;
  tracking_active: boolean;
  error: string;
  remote_id: string | null;
  lookup_url: string | null;
  created_at: string;
}
