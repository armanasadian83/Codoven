import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnsupportedMediaTypeException } from "@nestjs/common";
import { RateLimiterService } from "./rate-limiter.service";
import type { AuthRequest } from "./auth.types";

@Injectable()
export class RequestSecurityGuard implements CanActivate {
  private readonly origins: Set<string>;
  constructor(private readonly limiter: RateLimiterService) {
    if (process.env.NODE_ENV === "production" && !process.env.FRONTEND_ORIGINS?.trim()) {
      throw new Error("FRONTEND_ORIGINS must be configured explicitly in production.");
    }
    const values = (process.env.FRONTEND_ORIGINS || "http://localhost:3000,http://127.0.0.1:3000").split(",").map((value) => value.trim()).filter(Boolean);
    if (!values.length) throw new Error("FRONTEND_ORIGINS requires at least one origin.");
    this.origins = new Set(values.map((value) => {
      const url = new URL(value);
      if (url.origin !== value || !["http:", "https:"].includes(url.protocol)) throw new Error("FRONTEND_ORIGINS must contain exact HTTP(S) origins without paths.");
      if (process.env.NODE_ENV === "production" && url.protocol !== "https:") throw new Error("Production FRONTEND_ORIGINS must use HTTPS.");
      return value;
    }));
  }

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const response = context.switchToHttp().getResponse();
    const path = request.path.replace(/\/+$/, "").toLowerCase();
    const ip = request.socket?.remoteAddress ?? "unknown"; // Never trust arbitrary forwarded identity headers.
    try {
      this.limiter.check("global:" + ip, 240, 60_000);
      if (path.endsWith("/auth/login")) this.limiter.check("login-ip:" + ip, 20, 60_000);
      if (request.method === "POST" && path.endsWith("/requests")) this.limiter.check("contact:" + ip, 20, 60_000);
    } catch (error) { response.setHeader("Retry-After", "60"); throw error; }
    if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) {
      if (typeof request.headers.origin !== "string" || !this.origins.has(request.headers.origin)
        || request.headers["sec-fetch-site"] === "cross-site") {
        throw new ForbiddenException("مبدأ درخواست مجاز نیست.");
      }
      if (!path.endsWith("/auth/logout")) {
        const contentType = request.headers["content-type"];
        if (typeof contentType !== "string" || contentType.split(";")[0].trim().toLowerCase() !== "application/json") {
          throw new UnsupportedMediaTypeException("اطلاعات باید با قالب JSON ارسال شود.");
        }
      }
    }
    return true;
  }
}
