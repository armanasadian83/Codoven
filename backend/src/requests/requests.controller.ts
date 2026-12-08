import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from "@nestjs/common";
import { CreateRequestDto, ListRequestsDto, UpdateRequestDto } from "./requests.dto";
import { RequestsService } from "./requests.service";
import { Public } from "../auth/auth.decorators";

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
}
