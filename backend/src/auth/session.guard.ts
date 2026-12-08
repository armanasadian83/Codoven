import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PUBLIC_ROUTE, ROLES } from "./auth.decorators";
import { AuthService, readSessionCookie } from "./auth.service";
import type { AuthRequest } from "./auth.types";

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext) {
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC_ROUTE, [context.getHandler(), context.getClass()])) return true;
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const token = readSessionCookie(request.headers.cookie);
    const session = token ? await this.auth.authenticate(token) : null;
    if (!session) {
      throw new UnauthorizedException("برای ادامه وارد حساب شوید.");
    }
    request.auth = session;
    const roles = this.reflector.getAllAndOverride<string[]>(ROLES, [context.getHandler(), context.getClass()]);
    if (roles && !roles.includes(session.admin.role)) throw new ForbiddenException("اجازه دسترسی به این بخش را ندارید.");
    if (!["GET", "HEAD", "OPTIONS"].includes(request.method) && !this.auth.validCsrf(token!, request.headers["x-csrf-token"])) {
      throw new ForbiddenException("شناسه امنیتی درخواست معتبر نیست. صفحه را تازه‌سازی کنید.");
    }
    return true;
  }
}
