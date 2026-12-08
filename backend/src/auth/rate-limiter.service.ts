import { HttpException, Injectable } from "@nestjs/common";
import { createHash } from "node:crypto";

type Bucket = { count: number; reset: number };

@Injectable()
export class RateLimiterService {
  private readonly buckets = new Map<string, Bucket>();

  check(key: string, limit: number, windowMs: number) {
    const now = Date.now();
    const current = this.buckets.get(key);
    if (current && current.reset > now && current.count >= limit) {
      throw new HttpException("تعداد تلاش‌ها بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.", 429);
    }
    if (!current || current.reset <= now) {
      if (this.buckets.size >= 10000) {
        for (const [candidate, value] of this.buckets) if (value.reset <= now) this.buckets.delete(candidate);
        // Bound memory without forgetting live limits under attacker-controlled keys.
        if (this.buckets.size >= 10000) throw new HttpException("تعداد تلاش‌ها بیش از حد مجاز است.", 429);
      }
      this.buckets.set(key, { count: 1, reset: now + windowMs });
    } else current.count++;
  }

  accountKey(email: string) { return "login-account:" + createHash("sha256").update(email.trim().toLowerCase()).digest("hex"); }
  clear(key: string) { this.buckets.delete(key); }
}
