import { BadRequestException, Injectable, UnauthorizedException } from "@nestjs/common";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { DatabaseService } from "../database/database.service";
import { AuthRepository } from "./auth.repository";
import { PasswordService } from "./password.service";
import { PASSWORD_LENGTH_MESSAGE, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "./password-policy";
import type { AuthRequest } from "./auth.types";

export const sessionCookieName = () => process.env.NODE_ENV === "production" ? "__Host-codoven_session" : "codoven_session";
export const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");
export const csrfFor = (token: string) => createHash("sha256").update("codoven:csrf:v1:" + token).digest("base64url");

export function readSessionCookie(header: string | string[] | undefined) {
  if (typeof header !== "string") return null;
  const name = sessionCookieName();
  const cookies = header.split(";").map((part) => part.trim()).filter((part) => part.startsWith(name + "="));
  if (cookies.length !== 1) return null;
  const token = cookies[0].slice(name.length + 1);
  return /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null;
}

export function sessionCookie(token: string | null) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return sessionCookieName() + "=" + (token ?? "") + "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" + (token ? "28800" : "0") + secure;
}

@Injectable()
export class AuthService {
  constructor(private readonly repository: AuthRepository, private readonly passwords: PasswordService, private readonly db: DatabaseService) {}

  async login(email: string, password: string) {
    const user = await this.repository.byEmail(email);
    const matches = await this.passwords.verify(user?.password_hash ?? null, password);
    if (!matches || !user?.is_active) throw new UnauthorizedException("ایمیل یا رمز عبور صحیح نیست.");
    const token = randomBytes(32).toString("base64url");
    const admin = await this.repository.createSession(user.id, tokenHash(token), user.password_hash!, user.email);
    return { token, admin, csrfToken: csrfFor(token) };
  }

  async authenticate(token: string) {
    const admin = await this.repository.session(tokenHash(token));
    return admin ? { admin, token } : null;
  }

  validCsrf(token: string, value: string | string[] | undefined) {
    if (typeof value !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(value)) return false;
    const actual = Buffer.from(value);
    const expected = Buffer.from(csrfFor(token));
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  }

  async logout(token: string) { await this.repository.deleteSession(tokenHash(token)); }
  assignees() { return this.repository.assignees(); }

  async changePassword(request: AuthRequest, currentPassword: string, newPassword: string) {
    const id = request.auth!.admin.id;
    const before = await this.repository.byId(id);
    if (!before?.is_active || !(await this.passwords.verify(before.password_hash, currentPassword))) {
      throw new BadRequestException("رمز عبور فعلی صحیح نیست.");
    }
    if (currentPassword === newPassword) throw new BadRequestException("رمز عبور جدید باید متفاوت باشد.");
    const hash = await this.passwords.hash(newPassword);
    await this.db.transaction(async (executor) => {
      await this.repository.lockAdmins(executor);
      await this.repository.requireActorSession(id, tokenHash(request.auth!.token), executor);
      const current = await this.repository.byId(id, executor);
      if (!current?.is_active || current.password_hash !== before.password_hash) throw new UnauthorizedException("دوباره وارد حساب شوید.");
      await this.repository.setPassword(id, hash, executor);
      await this.repository.revokeSessions(id, executor);
    });
  }

  async provisionManager(email: string, name: string, password: string) {
    if ([...password].length < PASSWORD_MIN_LENGTH || [...password].length > PASSWORD_MAX_LENGTH) {
      throw new BadRequestException(PASSWORD_LENGTH_MESSAGE);
    }
    const hash = await this.passwords.hash(password);
    return this.repository.provisionManager(email, name, hash);
  }
}
