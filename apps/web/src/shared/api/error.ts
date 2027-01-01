export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export function messageFor(error: unknown) {
  if (error instanceof ApiError) return error.message;
  if (error instanceof TypeError || error instanceof DOMException)
    return 'Mất kết nối với máy chủ. Kiểm tra mạng rồi thử lại.';
  return error instanceof Error ? error.message : 'Không thực hiện được thao tác.';
}
