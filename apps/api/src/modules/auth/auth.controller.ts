import type { User } from '#shared/model';
import { Body, Controller, Get, HttpCode, Inject, Post, Req, Res } from '@nestjs/common';
import { type Request, type Response } from 'express';
import { Me, Public, Roles } from '../../common/decorators/access.decorator';
import { sessionCookie } from '../../config/environment';
import { EnrollmentService } from './enrollment.service';
import { AuthService } from './auth.service';
import type { Session } from './session.service';

const maxAge = 12 * 60 * 60 * 1000;
const cookieOptions = { httpOnly: true, sameSite: 'strict' as const, path: '/' };
@Controller('auth')
export class AuthController {
  constructor(
    @Inject(AuthService) private readonly auth: AuthService,
    @Inject(EnrollmentService) private readonly enrollment: EnrollmentService,
  ) {}
  private signIn(res: Response, session: Session & { remember?: boolean }) {
    const { name, secure } = sessionCookie(res.req);
    res.cookie(name, session.token, { ...cookieOptions, secure, ...(session.remember && { maxAge }) });
    return session.user;
  }
  @Public() @Get('session') session(@Req() req: Request) {
    return this.auth.session(req.cookies[sessionCookie(req).name], req.headers.host);
  }
  @Public() @Post('login') @HttpCode(200) async login(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.signIn(res, await this.auth.login(body, req.ip, req.cookies[sessionCookie(req).name]));
  }
  @Roles('owner') @Post('invite') @HttpCode(200) invite(@Body() body: unknown, @Me() user: User) {
    return this.enrollment.inviteStaff(body, user);
  }
  @Public() @Post('invitation') @HttpCode(200) invitation(@Body() body: unknown, @Req() req: Request) {
    return this.enrollment.preview(body, req.ip);
  }
  @Public() @Post('email') @HttpCode(200) email(@Body() body: unknown, @Req() req: Request) {
    return this.enrollment.start(body, req.ip);
  }
  @Post('email/bind') @HttpCode(200) bind(@Body() body: unknown, @Req() req: Request, @Me() user: User) {
    return this.enrollment.start(body, req.ip, user);
  }
  @Public() @Post('activate') @HttpCode(200) async activate(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.signIn(
      res,
      await this.enrollment.complete(body, req.ip, req.cookies[sessionCookie(req).name]),
    );
  }
  @Public() @Post('demo') @HttpCode(200) async demo(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.signIn(
      res,
      await this.auth.demo(req.socket.remoteAddress, req.ip, req.cookies[sessionCookie(req).name]),
    );
  }
  @Post('password') @HttpCode(200) async changePassword(
    @Body() body: unknown,
    @Me() user: User,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.signIn(res, await this.auth.changePassword(body, user));
  }
  @Post('logout') @HttpCode(200) async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.auth.logout(req.cookies[sessionCookie(req).name]);
    const { name, secure } = sessionCookie(req);
    res.clearCookie(name, { ...cookieOptions, secure });
    return result;
  }
}
