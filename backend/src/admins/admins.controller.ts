import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from "@nestjs/common";
import { CreateAdminDto, ListAdminsDto, UpdateAdminDto } from "./admins.dto";
import { AdminsService } from "./admins.service";

@Controller("admins")
export class AdminsController {
  constructor(private readonly service: AdminsService) {}

  @Get()
  list(@Query() query: ListAdminsDto) { return this.service.list(query); }

  @Post()
  create(@Body() dto: CreateAdminDto) { return this.service.create(dto); }

  @Patch(":id")
  update(@Param("id", new ParseUUIDPipe({ version: "4" })) id: string, @Body() dto: UpdateAdminDto) {
    return this.service.update(id, dto);
  }
}
