import { Controller, Get, Module } from "@nestjs/common";
import { DatabaseService } from "../database/database.service";

@Controller("health")
class HealthController {
  constructor(private readonly db: DatabaseService) {}

  @Get()
  async health() {
    await this.db.query("SELECT 1");
    return { status: "ok", database: this.db.kind };
  }
}

@Module({ controllers: [HealthController] })
export class HealthModule {}
