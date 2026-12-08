import { Module } from "@nestjs/common";
import { AdminsModule } from "../admins/admins.module";
import { RequestsController } from "./requests.controller";
import { RequestsRepository } from "./requests.repository";
import { RequestsService } from "./requests.service";

@Module({ imports: [AdminsModule], controllers: [RequestsController], providers: [RequestsService, RequestsRepository], exports: [RequestsRepository] })
export class RequestsModule {}
