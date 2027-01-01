import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common';
import { ZodError } from 'zod';
import { RuleError } from '#shared/domain';
import type { Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (res.headersSent) return;
    let status = 500,
      message = 'Máy chủ gặp sự cố. Vui lòng thử lại.';
    if (error instanceof HttpException) {
      status = error.getStatus();
      message = error.message;
      if (status === 404) message = 'Không tìm thấy tài nguyên.';
      if (status === 413) message = 'Dữ liệu quá lớn.';
    } else if (error instanceof RuleError) {
      status = 409;
      message = error.message;
    } else if (error instanceof ZodError) {
      const issue = error.issues[0];
      status = 400;
      message =
        'Vui lòng kiểm tra dữ liệu' +
        (issue.path.length ? ' (' + issue.path.join('.') + ')' : '') +
        '. ' +
        issue.message;
    } else if (error && typeof error === 'object' && 'code' in error) {
      if (error.code === '23505') {
        status = 409;
        message = 'Tên, mã hoặc số điện thoại này đã được sử dụng.';
      } else if (error.code === '23503') {
        status = 409;
        message = 'Dữ liệu tham chiếu không còn hợp lệ.';
      } else if (['23514', '22003', '22P02', '22008', '22007'].includes(String(error.code))) {
        status = 400;
        message = 'Giá trị nằm ngoài giới hạn cho phép.';
      } else if (['ECONNREFUSED', '57P01', '53300', '57014'].includes(String(error.code))) {
        status = 503;
        message = 'Chưa kết nối được cơ sở dữ liệu. Vui lòng thử lại.';
      }
    }
    if (status >= 500)
      console.error(
        '[moc]',
        error instanceof Error
          ? error.stack?.replace(/postgres(ql)?:\/\/[^\s]+/g, '[DATABASE]')
          : String(error),
      );
    res.status(status).json({ statusCode: status, message });
  }
}
