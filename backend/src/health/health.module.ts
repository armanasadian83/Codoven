import { Controller, Get, Module } from "@nestjs/common";
import { DatabaseService } from "../database/database.service";
import { Public } from "../auth/auth.decorators";

@Controller("health")
class HealthController {
  constructor(private readonly db: DatabaseService) {}

  @Public()
  @Get()
  async health() {
    await this.db.query("SELECT 1");
    return { status: "ok" };
  }
}

@Module({ controllers: [HealthController] })
export class HealthModule {}
