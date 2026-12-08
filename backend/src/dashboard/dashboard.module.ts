import { Controller, Get, Injectable, Module } from "@nestjs/common";
import { RequestsModule } from "../requests/requests.module";
import { RequestsRepository } from "../requests/requests.repository";
import { ListRequestsDto } from "../requests/requests.dto";
import { DashboardRepository } from "./dashboard.repository";

@Injectable()
class DashboardService {
  constructor(
    private readonly repository: DashboardRepository,
    private readonly requests: RequestsRepository,
  ) {}

  async summary() {
    const query = new ListRequestsDto();
    query.pageSize = 5;
    const snapshot = await this.repository.snapshot();
    const recent = await this.requests.list(query);
    return { ...snapshot, recentRequests: recent.items };
  }
}

@Controller("dashboard")
class DashboardController {
  constructor(private readonly service: DashboardService) {}

  @Get()
  summary() { return this.service.summary(); }
}

@Module({
  imports: [RequestsModule],
  controllers: [DashboardController],
  providers: [DashboardRepository, DashboardService],
})
export class DashboardModule {}
