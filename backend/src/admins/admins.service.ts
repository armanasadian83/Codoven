import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { AdminsRepository } from "./admins.repository";
import { CreateAdminDto, ListAdminsDto, UpdateAdminDto } from "./admins.dto";

@Injectable()
export class AdminsService {
  constructor(private readonly repository: AdminsRepository) {}

  list(query: ListAdminsDto) { return this.repository.list(query); }

  async create(dto: CreateAdminDto) {
    try { return await this.repository.create(dto); }
    catch (error) { this.rethrow(error); }
  }

  async update(id: string, dto: UpdateAdminDto) {
    if (!Object.values(dto).some((value) => value !== undefined)) {
      throw new BadRequestException("حداقل یک مقدار برای ویرایش وارد کنید.");
    }
    try {
      const admin = await this.repository.update(id, dto);
      if (!admin) throw new NotFoundException("ادمین پیدا نشد.");
      return admin;
    } catch (error) { this.rethrow(error); }
  }

  private rethrow(error: unknown): never {
    if ((error as { code?: string })?.code === "23505") {
      throw new ConflictException("این ایمیل قبلاً برای ادمین دیگری ثبت شده است.");
    }
    throw error;
  }
}
