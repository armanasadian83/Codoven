import { HttpException, Injectable } from "@nestjs/common";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const N = 131072;
const R = 8;
const P = 1;

@Injectable()
export class PasswordService {
  private active = 0;

  async hash(password: string): Promise<string> {
    const salt = randomBytes(16);
    const derived = await this.derive(password, salt);
    return ["scrypt", N, R, P, salt.toString("base64url"), derived.toString("base64url")].join("$");
  }

  async verify(encoded: string | null, password: string): Promise<boolean> {
    const parts = encoded?.split("$") ?? [];
    const valid = parts.length === 6 && parts[0] === "scrypt" && parts[1] === String(N)
      && parts[2] === String(R) && parts[3] === String(P)
      && /^[A-Za-z0-9_-]{22}$/.test(parts[4]) && /^[A-Za-z0-9_-]{86}$/.test(parts[5]);
    // Unknown users still pay the same KDF cost; the dummy value is not a login credential.
    const salt = valid ? Buffer.from(parts[4], "base64url") : Buffer.alloc(16, 0x5a);
    const expected = valid ? Buffer.from(parts[5], "base64url") : Buffer.alloc(64);
    const actual = await this.derive(password, salt);
    return timingSafeEqual(actual, expected) && valid;
  }

  private async derive(password: string, salt: Buffer): Promise<Buffer> {
    if (this.active >= 2) throw new HttpException("سرور مشغول است. کمی بعد دوباره تلاش کنید.", 429);
    this.active++;
    try {
      return await new Promise<Buffer>((resolve, reject) => {
        scrypt(password, salt, 64, { N, r: R, p: P, maxmem: 160 * 1024 * 1024 }, (error, key) => {
          if (error) reject(error); else resolve(key);
        });
      });
    } finally { this.active--; }
  }
}
