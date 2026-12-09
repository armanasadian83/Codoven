import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, Req } from "@nestjs/common";
import { CreateRequestDto, ListRequestsDto, UpdateRequestDto } from "./requests.dto";
import { RequestsService } from "./requests.service";
import { Public, Roles } from "../auth/auth.decorators";
import type { AuthRequest } from "../auth/auth.types";

@Controller("requests")
export class RequestsController {
  constructor(private readonly service: RequestsService) {}

  @Public()
  @Post()
  create(@Body() dto: CreateRequestDto) { return this.service.create(dto); }

  @Get()
  list(@Query() query: ListRequestsDto) { return this.service.list(query); }

  @Get(":id")
  detail(@Param("id", new ParseUUIDPipe({ version: "4" })) id: string) { return this.service.detail(id); }

  @Patch(":id")
  update(@Param("id", new ParseUUIDPipe({ version: "4" })) id: string, @Body() dto: UpdateRequestDto) {
    return this.service.update(id, dto);
  }

  @Delete(":id")
  @HttpCode(204)
  @Roles("manager")
  remove(@Param("id", new ParseUUIDPipe({ version: "4" })) id: string, @Req() request: AuthRequest) {
    return this.service.remove(id, request.auth!);
  }
}
