import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { createHash } from "node:crypto";
import { DatabaseService } from "../database/database.service";
import { AdminsRepository } from "../admins/admins.repository";
import { iso } from "../common/transforms";
import { CreateRequestDto, ListRequestsDto, UpdateRequestDto } from "./requests.dto";
import { RequestsRepository } from "./requests.repository";
import { AuthRepository } from "../auth/auth.repository";
import { tokenHash } from "../auth/auth.service";
import type { AuthPrincipal } from "../auth/auth.types";

@Injectable()
export class RequestsService {
  constructor(
    private readonly repository: RequestsRepository,
    private readonly admins: AdminsRepository,
    private readonly db: DatabaseService,
    private readonly auth: AuthRepository,
  ) {}

  list(query: ListRequestsDto) { return this.repository.list(query); }

  async detail(id: string) {
    const request = await this.repository.findById(id);
    if (!request) throw new NotFoundException("درخواست پیدا نشد.");
    return request;
  }

  async create(dto: CreateRequestDto) {
    const hash = createHash("sha256").update(JSON.stringify({
      name: dto.name, phone: dto.phone, description: dto.description,
      serviceIds: [...dto.serviceIds].sort(),
    })).digest("hex");
    const replay = async () => {
      if (!dto.submissionKey) return null;
      const previous = await this.repository.findSubmission(dto.submissionKey);
      if (!previous) return null;
      if (previous.submission_hash !== hash) {
        throw new ConflictException("شناسه ارسال برای اطلاعات متفاوت استفاده شده است.");
      }
      return { id: previous.id, createdAt: iso(previous.created_at) };
    };
    const previous = await replay();
    if (previous) return previous;
    try {
      return await this.db.transaction((executor) => this.repository.insert(dto, hash, executor));
    } catch (error) {
      if ((error as { code?: string })?.code === "23505") {
        const existing = await replay();
        if (existing) return existing;
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateRequestDto) {
    if (!Object.values(dto).some((value) => value !== undefined)) {
      throw new BadRequestException("حداقل یک مقدار برای ویرایش وارد کنید.");
    }
    return this.db.transaction(async (executor) => {
      const current = await this.repository.lock(id, executor);
      if (!current) throw new NotFoundException("درخواست پیدا نشد.");
      if (dto.assignedAdminId) {
        const admin = await this.admins.findById(dto.assignedAdminId, executor, true);
        if (!admin?.isActive) throw new BadRequestException("مسئول پیگیری باید یک ادمین فعال باشد.");
      }
      await this.repository.update(id, dto, executor);
      if (dto.status && dto.status !== current.status) {
        await this.repository.addHistory(id, current.status, dto.status, executor);
      }
      return this.repository.findById(id, executor);
    });
  }

  async remove(id: string, actor: AuthPrincipal): Promise<void> {
    await this.db.transaction(async (executor) => {
      // Recheck the live manager session under the same lock used for access changes.
      await this.auth.lockAdmins(executor);
      await this.auth.requireActorSession(actor.admin.id, tokenHash(actor.token), executor, true);
      if (!await this.repository.remove(id, executor)) {
        throw new NotFoundException("درخواست پیدا نشد.");
      }
    });
  }
}
