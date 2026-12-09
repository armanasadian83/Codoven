import { Injectable } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { DatabaseService, type DatabaseExecutor } from "../database/database.service";
import { iso, normalizePhone } from "../common/transforms";
import type { CreateRequestDto, ListRequestsDto, RequestStatus, UpdateRequestDto } from "./requests.dto";
import type { RequestDetail, RequestHistory, RequestRow, RequestSummary } from "./requests.types";

function containsPattern(value: string | undefined) {
  return value ? "%" + value.replace(/[\\%_]/g, "\\$&") + "%" : null;
}

function toSummary(row: RequestRow): RequestSummary {
  return {
    id: row.id, name: row.name, phone: row.phone, description: row.description,
    status: row.status, internalNote: row.internal_note,
    assignedAdminId: row.assigned_admin_id,
    assignedAdmin: row.assigned_admin_id ? { id: row.assigned_admin_id, name: row.assigned_admin_name ?? "" } : null,
    services: row.services,
    createdAt: iso(row.created_at), updatedAt: iso(row.updated_at),
  };
}

@Injectable()
export class RequestsRepository {
  constructor(private readonly db: DatabaseService) {}

  async list(query: ListRequestsDto) {
    const params = [containsPattern(query.q), containsPattern(query.q ? normalizePhone(query.q) : undefined), query.status || null, query.serviceId || null];
    const total = await this.db.query<{ total: number }>(
      `SELECT count(*)::int AS total FROM requests r
       WHERE ($1::text IS NULL OR r.name ILIKE $1 OR ($2::text IS NOT NULL AND r.phone ILIKE $2))
         AND ($3::text IS NULL OR r.status = $3)
         AND ($4::text IS NULL OR EXISTS (SELECT 1 FROM request_services f WHERE f.request_id = r.id AND f.service_id = $4))`,
      params,
    );
    const result = await this.db.query<RequestRow>(
      `SELECT r.*, a.name AS assigned_admin_name,
         COALESCE((SELECT jsonb_agg(jsonb_build_object('id',s.id,'title',s.title) ORDER BY s.id)
           FROM request_services rs JOIN services s ON s.id = rs.service_id
           WHERE rs.request_id = r.id), '[]'::jsonb) AS services
       FROM requests r LEFT JOIN admins a ON a.id = r.assigned_admin_id
       WHERE ($1::text IS NULL OR r.name ILIKE $1 OR ($2::text IS NOT NULL AND r.phone ILIKE $2))
         AND ($3::text IS NULL OR r.status = $3)
         AND ($4::text IS NULL OR EXISTS (SELECT 1 FROM request_services f WHERE f.request_id = r.id AND f.service_id = $4))
       ORDER BY r.created_at DESC, r.id DESC LIMIT $5 OFFSET $6`,
      [...params, query.pageSize, (query.page - 1) * query.pageSize],
    );
    return { items: result.rows.map(toSummary), total: total.rows[0].total, page: query.page, pageSize: query.pageSize };
  }

  async findById(id: string, executor: DatabaseExecutor = this.db): Promise<RequestDetail | null> {
    const result = await executor.query<RequestRow>(
      `SELECT r.*, a.name AS assigned_admin_name,
         COALESCE((SELECT jsonb_agg(jsonb_build_object('id',s.id,'title',s.title) ORDER BY s.id)
           FROM request_services rs JOIN services s ON s.id = rs.service_id
           WHERE rs.request_id = r.id), '[]'::jsonb) AS services
       FROM requests r LEFT JOIN admins a ON a.id = r.assigned_admin_id
       WHERE r.id = $1`,
      [id],
    );
    if (!result.rows[0]) return null;
    const history = await executor.query<{ id: string; from_status: RequestStatus | null; to_status: RequestStatus; created_at: string | Date }>(
      "SELECT * FROM request_history WHERE request_id=$1 ORDER BY created_at,id", [id],
    );
    return {
      ...toSummary(result.rows[0]),
      history: history.rows.map((row): RequestHistory => ({
        id: row.id, fromStatus: row.from_status, toStatus: row.to_status, createdAt: iso(row.created_at),
      })),
    };
  }

  async findSubmission(key: string) {
    const result = await this.db.query<{ id: string; submission_hash: string; created_at: string | Date }>(
      "SELECT id,submission_hash,created_at FROM requests WHERE submission_key=$1", [key],
    );
    return result.rows[0] ?? null;
  }

  async insert(dto: CreateRequestDto, hash: string, executor: DatabaseExecutor) {
    const id = randomUUID();
    const result = await executor.query<{ id: string; created_at: Date | string }>(
      `INSERT INTO requests(id,name,phone,description,submission_key,submission_hash)
       VALUES($1,$2,$3,$4,$5,$6) RETURNING id,created_at`,
      [id, dto.name, dto.phone, dto.description, dto.submissionKey ?? null, dto.submissionKey ? hash : null],
    );
    for (const serviceId of dto.serviceIds) {
      await executor.query("INSERT INTO request_services(request_id,service_id) VALUES($1,$2)", [id, serviceId]);
    }
    await this.addHistory(id, null, "new", executor);
    return { id, createdAt: iso(result.rows[0].created_at) };
  }

  async lock(id: string, executor: DatabaseExecutor) {
    const result = await executor.query<{ id: string; status: RequestStatus }>("SELECT id,status FROM requests WHERE id=$1 FOR UPDATE", [id]);
    return result.rows[0] ?? null;
  }

  async update(id: string, dto: UpdateRequestDto, executor: DatabaseExecutor) {
    // Separate presence from value so null clears an assignee while omission keeps it.
    await executor.query(
      `UPDATE requests SET
         status = CASE WHEN $2::boolean THEN $3::text ELSE status END,
         internal_note = CASE WHEN $4::boolean THEN $5::text ELSE internal_note END,
         assigned_admin_id = CASE WHEN $6::boolean THEN $7::uuid ELSE assigned_admin_id END,
         updated_at = now()
       WHERE id = $1`,
      [id, dto.status !== undefined, dto.status ?? null,
        dto.internalNote !== undefined, dto.internalNote ?? null,
        dto.assignedAdminId !== undefined, dto.assignedAdminId ?? null],
    );
  }

  async remove(id: string, executor: DatabaseExecutor): Promise<boolean> {
    // Foreign keys cascade only this request's service links and status history.
    const result = await executor.query<{ id: string }>("DELETE FROM requests WHERE id=$1 RETURNING id", [id]);
    return result.rows.length === 1;
  }

  async addHistory(id: string, from: RequestStatus | null, to: RequestStatus, executor: DatabaseExecutor) {
    await executor.query("INSERT INTO request_history(id,request_id,from_status,to_status) VALUES($1,$2,$3,$4)", [randomUUID(), id, from, to]);
  }
}
