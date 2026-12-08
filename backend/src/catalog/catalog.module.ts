import { Controller, Get, Injectable, Module } from "@nestjs/common";
import { DatabaseService } from "../database/database.service";
import { Public } from "../auth/auth.decorators";

@Injectable()
class CatalogRepository {
  constructor(private readonly db: DatabaseService) {}

  async list() {
    const result = await this.db.query<{ id: string; title: string }>(
      "SELECT id,title FROM services ORDER BY array_position(ARRAY['website','telegram','ai','mobile','wordpress','cms','crm'],id)",
    );
    return { items: result.rows };
  }
}

@Injectable()
class CatalogService {
  constructor(private readonly repository: CatalogRepository) {}

  list() { return this.repository.list(); }
}

@Controller("services")
class CatalogController {
  constructor(private readonly service: CatalogService) {}

  @Public()
  @Get()
  list() { return this.service.list(); }
}

@Module({ providers: [CatalogRepository, CatalogService], controllers: [CatalogController] })
export class CatalogModule {}
