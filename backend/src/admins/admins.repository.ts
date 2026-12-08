import { Injectable } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { DatabaseService, type DatabaseExecutor } from "../database/database.service";
import { iso } from "../common/transforms";
import type { CreateAdminDto, ListAdminsDto, UpdateAdminDto } from "./admins.dto";
import type { Admin, AdminRow } from "./admins.types";

export function toAdmin(row: AdminRow): Admin {
  return {
    id: row.id, name: row.name, email: row.email, phone: row.phone,
    role: row.role, isActive: row.is_active,
    createdAt: iso(row.created_at), updatedAt: iso(row.updated_at),
  };
}

@Injectable()
export class AdminsRepository {
  constructor(private readonly db: DatabaseService) {}

  async list(query: ListAdminsDto) {
    const params: unknown[] = [];
    const clauses: string[] = [];
    if (query.q) {
      params.push(`%${query.q}%`);
      clauses.push(`(name ILIKE $${params.length} OR email ILIKE $${params.length} OR phone ILIKE $${params.length})`);
    }
    if (query.isActive !== undefined) {
      params.push(query.isActive);
      clauses.push(`is_active = $${params.length}`);
    }
    const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const result = await this.db.query<AdminRow>(`SELECT * FROM admins ${where} ORDER BY created_at DESC, id DESC`, params);
    return { items: result.rows.map(toAdmin), total: result.rows.length };
  }

  async findById(id: string, executor: DatabaseExecutor = this.db, lock = false) {
    const result = await executor.query<AdminRow>(`SELECT * FROM admins WHERE id = $1${lock ? " FOR UPDATE" : ""}`, [id]);
    return result.rows[0] ? toAdmin(result.rows[0]) : null;
  }

  async create(dto: CreateAdminDto) {
    const result = await this.db.query<AdminRow>(
      "INSERT INTO admins (id,name,email,phone,role) VALUES ($1,$2,$3,$4,$5) RETURNING *",
      [randomUUID(), dto.name, dto.email, dto.phone ?? "", dto.role],
    );
    return toAdmin(result.rows[0]);
  }

  async update(id: string, dto: UpdateAdminDto) {
    const columns: Record<keyof UpdateAdminDto, string> = {
      name: "name", email: "email", phone: "phone", role: "role", isActive: "is_active",
    };
    const params: unknown[] = [id];
    const changes: string[] = [];
    for (const key of Object.keys(columns) as (keyof UpdateAdminDto)[]) {
      if (dto[key] !== undefined) {
        params.push(dto[key]);
        changes.push(`${columns[key]} = $${params.length}`);
      }
    }
    const result = await this.db.query<AdminRow>(
      `UPDATE admins SET ${changes.join(", ")}, updated_at=now() WHERE id=$1 RETURNING *`, params,
    );
    return result.rows[0] ? toAdmin(result.rows[0]) : null;
  }
}
