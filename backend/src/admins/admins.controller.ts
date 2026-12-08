import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, Req } from "@nestjs/common";
import { CreateAdminDto, ListAdminsDto, UpdateAdminDto } from "./admins.dto";
import { AdminsService } from "./admins.service";
import { Roles } from "../auth/auth.decorators";
import type { AuthRequest } from "../auth/auth.types";

@Controller("admins")
@Roles("manager")
export class AdminsController {
  constructor(private readonly service: AdminsService) {}

  @Get()
  list(@Query() query: ListAdminsDto) { return this.service.list(query); }

  @Post()
  create(@Body() dto: CreateAdminDto, @Req() request: AuthRequest) { return this.service.create(dto, request.auth!); }

  @Patch(":id")
  update(@Param("id", new ParseUUIDPipe({ version: "4" })) id: string, @Body() dto: UpdateAdminDto, @Req() request: AuthRequest) {
    return this.service.update(id, dto, request.auth!);
  }
}
