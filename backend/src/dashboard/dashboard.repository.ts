import { Injectable } from "@nestjs/common";
import { DatabaseService } from "../database/database.service";

export interface DashboardCounts {
  totalRequests: number;
  newRequests: number;
  inProgressRequests: number;
  completedRequests: number;
  archivedRequests: number;
  totalAdmins: number;
  activeAdmins: number;
}

@Injectable()
export class DashboardRepository {
  constructor(private readonly db: DatabaseService) {}

  async snapshot() {
    const counts = await this.db.query<DashboardCounts>(`SELECT
      count(*)::int AS "totalRequests",
      count(*) FILTER(WHERE status='new')::int AS "newRequests",
      count(*) FILTER(WHERE status='in_progress')::int AS "inProgressRequests",
      count(*) FILTER(WHERE status='completed')::int AS "completedRequests",
      count(*) FILTER(WHERE status='archived')::int AS "archivedRequests",
      (SELECT count(*)::int FROM admins) AS "totalAdmins",
      (SELECT count(*)::int FROM admins WHERE is_active) AS "activeAdmins"
      FROM requests`);
    const breakdown = await this.db.query<{ serviceId: string; title: string; count: number }>(`
      SELECT s.id AS "serviceId",s.title,count(rs.request_id)::int AS count
      FROM services s LEFT JOIN request_services rs ON rs.service_id=s.id
      GROUP BY s.id,s.title ORDER BY count(rs.request_id) DESC,s.id`);
    return { ...counts.rows[0], serviceBreakdown: breakdown.rows };
  }
}
