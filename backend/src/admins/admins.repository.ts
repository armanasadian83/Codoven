import { Injectable } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { DatabaseService, type DatabaseExecutor } from "../database/database.service";
import { iso, normalizePhone } from "../common/transforms";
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

  async list(query: ListAdminsDto, executor: DatabaseExecutor = this.db) {
    // The SQL structure is fixed. Search text is a literal substring, not SQL or LIKE syntax.
    const search = query.q ? "%" + query.q.replace(/[\\%_]/g, "\\$&") + "%" : null;
    const normalizedPhone = query.q ? normalizePhone(query.q) : "";
    const phoneSearch = normalizedPhone ? "%" + normalizedPhone.replace(/[\\%_]/g, "\\$&") + "%" : null;
    const result = await executor.query<AdminRow>(
      `SELECT id, name, email, phone, role, is_active, created_at, updated_at
       FROM admins
       WHERE ($1::text IS NULL OR name ILIKE $1 OR email ILIKE $1 OR ($2::text IS NOT NULL AND phone ILIKE $2))
         AND ($3::boolean IS NULL OR is_active = $3)
       ORDER BY created_at DESC, id DESC`,
      [search, phoneSearch, query.isActive ?? null],
    );
    return { items: result.rows.map(toAdmin), total: result.rows.length };
  }

  async findById(id: string, executor: DatabaseExecutor = this.db, lock = false) {
    const sql = lock
      ? "SELECT id, name, email, phone, role, is_active, created_at, updated_at FROM admins WHERE id = $1 FOR UPDATE"
      : "SELECT id, name, email, phone, role, is_active, created_at, updated_at FROM admins WHERE id = $1";
    const result = await executor.query<AdminRow>(sql, [id]);
    return result.rows[0] ? toAdmin(result.rows[0]) : null;
  }

  async create(dto: CreateAdminDto, executor: DatabaseExecutor = this.db) {
    const result = await executor.query<AdminRow>(
      "INSERT INTO admins (id,name,email,phone,role) VALUES ($1,$2,$3,$4,$5) RETURNING id,name,email,phone,role,is_active,created_at,updated_at",
      [randomUUID(), dto.name, dto.email, dto.phone ?? "", dto.role],
    );
    return toAdmin(result.rows[0]);
  }

  async update(id: string, dto: UpdateAdminDto, executor: DatabaseExecutor = this.db) {
    // Presence flags preserve omitted fields, empty strings, and explicit false values.
    const result = await executor.query<AdminRow>(
      `UPDATE admins SET
         name = CASE WHEN $2::boolean THEN $3::text ELSE name END,
         email = CASE WHEN $4::boolean THEN $5::text ELSE email END,
         phone = CASE WHEN $6::boolean THEN $7::text ELSE phone END,
         role = CASE WHEN $8::boolean THEN $9::text ELSE role END,
         is_active = CASE WHEN $10::boolean THEN $11::boolean ELSE is_active END,
         updated_at = now()
       WHERE id = $1
       RETURNING id, name, email, phone, role, is_active, created_at, updated_at`,
      [id, dto.name !== undefined, dto.name ?? null,
        dto.email !== undefined, dto.email ?? null,
        dto.phone !== undefined, dto.phone ?? null,
        dto.role !== undefined, dto.role ?? null,
        dto.isActive !== undefined, dto.isActive ?? null],
    );
    return result.rows[0] ? toAdmin(result.rows[0]) : null;
  }
}
