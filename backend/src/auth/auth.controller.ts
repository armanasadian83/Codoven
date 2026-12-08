import { Body, Controller, Get, HttpCode, Post, Put, Req, Res } from "@nestjs/common";
import { Public } from "./auth.decorators";
import { ChangePasswordDto, LoginDto } from "./auth.dto";
import { AuthService, csrfFor, readSessionCookie, sessionCookie } from "./auth.service";
import { RateLimiterService } from "./rate-limiter.service";
import type { AuthRequest } from "./auth.types";

type CookieResponse = { setHeader: (name: string, value: string) => void };

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService, private readonly limiter: RateLimiterService) {}

  @Public()
  @Post("login")
  @HttpCode(200)
  async login(@Body() dto: LoginDto, @Req() request: AuthRequest, @Res({ passthrough: true }) response: CookieResponse) {
    const key = this.limiter.accountKey(dto.email);
    try { this.limiter.check(key, 5, 15 * 60_000); }
    catch (error) { response.setHeader("Retry-After", "900"); throw error; }
    const result = await this.auth.login(dto.email, dto.password);
    this.limiter.clear(key);
    const previous = readSessionCookie(request.headers.cookie);
    if (previous) await this.auth.logout(previous);
    response.setHeader("Set-Cookie", sessionCookie(result.token));
    return { admin: result.admin, csrfToken: result.csrfToken };
  }

  @Get("me")
  me(@Req() request: AuthRequest) { return { admin: request.auth!.admin, csrfToken: csrfFor(request.auth!.token) }; }

  @Get("assignees")
  assignees() { return this.auth.assignees(); }

  @Post("logout")
  @HttpCode(200)
  async logout(@Req() request: AuthRequest, @Res({ passthrough: true }) response: CookieResponse) {
    await this.auth.logout(request.auth!.token);
    response.setHeader("Set-Cookie", sessionCookie(null));
    return { ok: true };
  }

  @Put("password")
  async password(@Body() dto: ChangePasswordDto, @Req() request: AuthRequest, @Res({ passthrough: true }) response: CookieResponse) {
    await this.auth.changePassword(request, dto.currentPassword, dto.newPassword);
    response.setHeader("Set-Cookie", sessionCookie(null));
    return { ok: true };
  }
}
