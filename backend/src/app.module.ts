import { Module } from "@nestjs/common";
import { AdminsModule } from "./admins/admins.module";
import { CatalogModule } from "./catalog/catalog.module";
import { DashboardModule } from "./dashboard/dashboard.module";
import { DatabaseModule } from "./database/database.module";
import { HealthModule } from "./health/health.module";
import { RequestsModule } from "./requests/requests.module";
import { AuthModule } from "./auth/auth.module";

@Module({ imports: [DatabaseModule, AuthModule, HealthModule, CatalogModule, AdminsModule, RequestsModule, DashboardModule] })
export class AppModule {}
