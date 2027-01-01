import type { User } from '#shared/model';

// Giữ nội dung gốc trước khi Zod chuẩn hoá để nhận ra chính xác một yêu cầu gửi lại.
export type CommandContext = Readonly<{
  key: string;
  payload: string;
  hasPassword: boolean;
  ip: string | undefined;
}>;
export type StaffCommand = CommandContext & Readonly<{ user: User; sessionDigest: string }>;
