import { Transform } from "class-transformer";
import {
  IsBoolean, IsEmail, IsIn, IsString, Length, Matches, MaxLength, ValidateIf,
} from "class-validator";
import { email, phone, trim } from "../common/transforms";

export const ADMIN_ROLES = ["manager", "admin"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export class CreateAdminDto {
  @Transform(trim)
  @IsString()
  @Length(2, 100, { message: "نام باید بین ۲ تا ۱۰۰ نویسه باشد." })
  @Matches(/(?:\p{L}.*){2}/u, { message: "نام باید حداقل دو حرف داشته باشد." })
  name!: string;

  @Transform(email)
  @IsEmail({}, { message: "ایمیل معتبر وارد کنید." })
  @MaxLength(254)
  email!: string;

  @Transform(phone)
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @Matches(/^(?:\+?\d{8,15})?$/, { message: "شماره تماس معتبر وارد کنید." })
  phone?: string;

  @IsIn(ADMIN_ROLES, { message: "نقش انتخاب‌شده معتبر نیست." })
  role!: AdminRole;

  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @Length(12, 128, { message: "رمز عبور باید بین ۱۲ تا ۱۲۸ نویسه باشد." })
  password?: string;
}

export class UpdateAdminDto {
  @Transform(trim)
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @Length(2, 100, { message: "نام باید بین ۲ تا ۱۰۰ نویسه باشد." })
  @Matches(/(?:\p{L}.*){2}/u, { message: "نام باید حداقل دو حرف داشته باشد." })
  name?: string;

  @Transform(email)
  @ValidateIf((_object, value) => value !== undefined)
  @IsEmail({}, { message: "ایمیل معتبر وارد کنید." })
  @MaxLength(254)
  email?: string;

  @Transform(phone)
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @Matches(/^(?:\+?\d{8,15})?$/, { message: "شماره تماس معتبر وارد کنید." })
  phone?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(ADMIN_ROLES, { message: "نقش انتخاب‌شده معتبر نیست." })
  role?: AdminRole;

  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean;

  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @Length(12, 128, { message: "رمز عبور باید بین ۱۲ تا ۱۲۸ نویسه باشد." })
  password?: string;
}

export class ListAdminsDto {
  @Transform(trim)
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(200)
  q?: string;

  @Transform(({ value }) => value === "true" ? true : value === "false" ? false : value)
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean;
}
