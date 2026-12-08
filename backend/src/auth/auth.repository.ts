import { Injectable, UnauthorizedException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { DatabaseService, type DatabaseExecutor } from "../database/database.service";
import { iso } from "../common/transforms";
import type { AuthAdmin, CredentialRow } from "./auth.types";

export function publicAdmin(row: CredentialRow): AuthAdmin {
  return { id: row.id, name: row.name, email: row.email, phone: row.phone, role: row.role,
    isActive: row.is_active, createdAt: iso(row.created_at), updatedAt: iso(row.updated_at) };
}

@Injectable()
export class AuthRepository {
  constructor(private readonly db: DatabaseService) {}

  async byEmail(email: string, executor: DatabaseExecutor = this.db) {
    const result = await executor.query<CredentialRow>("SELECT * FROM admins WHERE lower(email)=$1", [email]);
    return result.rows[0] ?? null;
  }

  async byId(id: string, executor: DatabaseExecutor = this.db) {
    const result = await executor.query<CredentialRow>("SELECT * FROM admins WHERE id=$1", [id]);
    return result.rows[0] ?? null;
  }

  async requireActorSession(id: string, tokenHash: string, executor: DatabaseExecutor, manager = false) {
    const result = await executor.query<CredentialRow>(
      "SELECT a.* FROM admins a JOIN admin_sessions s ON s.admin_id=a.id WHERE a.id=$1 AND s.token_hash=$2 AND a.is_active=TRUE AND a.password_hash IS NOT NULL AND s.expires_at>now() AND s.last_seen_at>now()-interval '30 minutes' AND ($3::boolean=FALSE OR a.role='manager')", [id, tokenHash, manager]);
    if (!result.rows[0]) throw new UnauthorizedException("دسترسی حساب تغییر کرده است. دوباره وارد شوید.");
    return result.rows[0];
  }

  async lockAdmins(executor: DatabaseExecutor) {
    // Serialize all account administration, including the last-manager invariant.
    await executor.query("LOCK TABLE admins IN SHARE ROW EXCLUSIVE MODE");
  }

  async managerCountExcept(id: string, executor: DatabaseExecutor) {
    const result = await executor.query<{ count: number }>(
      "SELECT count(*)::int AS count FROM admins WHERE id<>$1 AND role='manager' AND is_active=TRUE AND password_hash IS NOT NULL", [id]);
    return result.rows[0].count;
  }

  async setPassword(id: string, hash: string, executor: DatabaseExecutor) {
    await executor.query("UPDATE admins SET password_hash=$2,updated_at=now() WHERE id=$1", [id, hash]);
  }

  async revokeSessions(id: string, executor: DatabaseExecutor = this.db) {
    await executor.query("DELETE FROM admin_sessions WHERE admin_id=$1", [id]);
  }

  async createSession(id: string, tokenHash: string, expectedPasswordHash: string, expectedEmail: string) {
    return this.db.transaction(async (executor) => {
      const current = await executor.query<CredentialRow>("SELECT * FROM admins WHERE id=$1 FOR UPDATE", [id]);
      if (!current.rows[0]?.is_active || current.rows[0].password_hash !== expectedPasswordHash || current.rows[0].email !== expectedEmail) {
        throw new UnauthorizedException("ایمیل یا رمز عبور صحیح نیست.");
      }
      await executor.query("DELETE FROM admin_sessions WHERE expires_at<=now() OR last_seen_at<=now()-interval '30 minutes'");
      await executor.query("DELETE FROM admin_sessions WHERE admin_id=$1 AND id IN (SELECT id FROM admin_sessions WHERE admin_id=$1 ORDER BY created_at DESC,id DESC OFFSET 9)", [id]);
      await executor.query("INSERT INTO admin_sessions(id,admin_id,token_hash,expires_at) VALUES($1,$2,$3,now()+interval '8 hours')", [randomUUID(), id, tokenHash]);
      return publicAdmin(current.rows[0]);
    });
  }

  async session(tokenHash: string) {
    const result = await this.db.query<CredentialRow>(
      "SELECT a.* FROM admin_sessions s JOIN admins a ON a.id=s.admin_id WHERE s.token_hash=$1 AND s.expires_at>now() AND s.last_seen_at>now()-interval '30 minutes' AND a.is_active=TRUE AND a.password_hash IS NOT NULL", [tokenHash]);
    if (!result.rows[0]) return null;
    await this.db.query("UPDATE admin_sessions SET last_seen_at=now() WHERE token_hash=$1 AND last_seen_at<now()-interval '1 minute'", [tokenHash]);
    return publicAdmin(result.rows[0]);
  }

  async deleteSession(tokenHash: string) {
    await this.db.query("DELETE FROM admin_sessions WHERE token_hash=$1", [tokenHash]);
  }

  async assignees() {
    const result = await this.db.query<{ id: string; name: string }>("SELECT id,name FROM admins WHERE is_active=TRUE ORDER BY name,id");
    return { items: result.rows.map((row) => ({ ...row, isActive: true as const })) };
  }

  async provisionManager(email: string, name: string, hash: string) {
    return this.db.transaction(async (executor) => {
      await this.lockAdmins(executor);
      const current = await this.byEmail(email, executor);
      if (current) {
        await executor.query("UPDATE admins SET password_hash=$2,role='manager',is_active=TRUE,updated_at=now() WHERE id=$1", [current.id, hash]);
        await this.revokeSessions(current.id, executor);
        return current.id;
      }
      const id = randomUUID();
      await executor.query("INSERT INTO admins(id,name,email,role,password_hash) VALUES($1,$2,$3,'manager',$4)", [id, name, email, hash]);
      return id;
    });
  }
}
