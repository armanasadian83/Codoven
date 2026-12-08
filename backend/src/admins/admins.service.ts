import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { AdminsRepository } from "./admins.repository";
import { CreateAdminDto, ListAdminsDto, UpdateAdminDto } from "./admins.dto";
import { AuthRepository } from "../auth/auth.repository";
import { PasswordService } from "../auth/password.service";
import { DatabaseService } from "../database/database.service";
import { tokenHash } from "../auth/auth.service";
import type { AuthPrincipal } from "../auth/auth.types";

@Injectable()
export class AdminsService {
  constructor(private readonly repository: AdminsRepository, private readonly auth: AuthRepository,
    private readonly passwords: PasswordService, private readonly db: DatabaseService) {}

  list(query: ListAdminsDto) { return this.repository.list(query); }

  async create(dto: CreateAdminDto, actor: AuthPrincipal) {
    const hash = dto.password ? await this.passwords.hash(dto.password) : null;
    try { return await this.db.transaction(async (executor) => {
      await this.auth.lockAdmins(executor);
      await this.auth.requireActorSession(actor.admin.id, tokenHash(actor.token), executor, true);
      const admin = await this.repository.create(dto, executor);
      if (hash) await this.auth.setPassword(admin.id, hash, executor);
      return admin;
    }); }
    catch (error) { this.rethrow(error); }
  }

  async update(id: string, dto: UpdateAdminDto, actor: AuthPrincipal) {
    if (!Object.values(dto).some((value) => value !== undefined)) {
      throw new BadRequestException("حداقل یک مقدار برای ویرایش وارد کنید.");
    }
    if (id === actor.admin.id && (dto.password !== undefined || dto.role === "admin" || dto.isActive === false)) {
      throw new BadRequestException("نمی‌توانید دسترسی حساب خود را تغییر دهید. برای تغییر رمز از بخش تغییر رمز عبور استفاده کنید.");
    }
    const hash = dto.password ? await this.passwords.hash(dto.password) : null;
    try {
      return await this.db.transaction(async (executor) => {
        await this.auth.lockAdmins(executor);
        await this.auth.requireActorSession(actor.admin.id, tokenHash(actor.token), executor, true);
        const current = await this.auth.byId(id, executor);
        if (!current) throw new NotFoundException("ادمین پیدا نشد.");
        const wasManager = current.role === "manager" && current.is_active && current.password_hash !== null;
        const staysManager = (dto.role ?? current.role) === "manager" && (dto.isActive ?? current.is_active);
        if (wasManager && !staysManager && await this.auth.managerCountExcept(id, executor) === 0) {
          throw new BadRequestException("حداقل یک مدیر فعال با امکان ورود باید باقی بماند.");
        }
        const profile = { ...dto };
        delete profile.password;
        const changesProfile = Object.values(profile).some((value) => value !== undefined);
        if (changesProfile) await this.repository.update(id, profile, executor);
        if (hash) await this.auth.setPassword(id, hash, executor);
        const accessChanged = (dto.role !== undefined && dto.role !== current.role)
          || (dto.isActive !== undefined && dto.isActive !== current.is_active)
          || (dto.email !== undefined && dto.email !== current.email);
        if (hash || accessChanged) await this.auth.revokeSessions(id, executor);
        return this.repository.findById(id, executor);
      });
    } catch (error) { this.rethrow(error); }
  }

  private rethrow(error: unknown): never {
    if ((error as { code?: string })?.code === "23505") {
      throw new ConflictException("این ایمیل قبلاً برای ادمین دیگری ثبت شده است.");
    }
    throw error;
  }
}
