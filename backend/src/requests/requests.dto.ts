import { Transform, Type } from "class-transformer";
import {
  ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsIn, IsInt,
  IsString, IsUUID, Length, Matches, Max, MaxLength, Min, ValidateIf,
} from "class-validator";
import { SERVICE_IDS } from "../catalog/services.catalog";
import { phone, trim } from "../common/transforms";

export const REQUEST_STATUSES = ["new", "in_progress", "completed", "archived"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export class CreateRequestDto {
  @Transform(trim)
  @IsString()
  @Length(2, 100, { message: "نام باید بین ۲ تا ۱۰۰ نویسه باشد." })
  @Matches(/(?:\p{L}.*){2}/u, { message: "نام باید حداقل دو حرف داشته باشد." })
  name!: string;

  @Transform(phone)
  @IsString()
  @Matches(/^\+?\d{8,15}$/, { message: "شماره تماس معتبر وارد کنید." })
  phone!: string;

  @IsArray()
  @ArrayMinSize(1, { message: "حداقل یک سرویس انتخاب کنید." })
  @ArrayMaxSize(7)
  @ArrayUnique()
  @IsIn(SERVICE_IDS, { each: true, message: "سرویس انتخاب‌شده معتبر نیست." })
  serviceIds!: string[];

  @Transform(trim)
  @IsString()
  @Length(10, 2000, { message: "توضیح پروژه باید بین ۱۰ تا ۲۰۰۰ نویسه باشد." })
  description!: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsUUID("4")
  submissionKey?: string;
}

export class UpdateRequestDto {
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(REQUEST_STATUSES)
  status?: RequestStatus;

  @Transform(trim)
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(4000, { message: "یادداشت نباید بیشتر از ۴۰۰۰ نویسه باشد." })
  internalNote?: string;

  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsUUID("4")
  assignedAdminId?: string | null;
}

export class ListRequestsDto {
  @Transform(trim)
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(200)
  q?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(REQUEST_STATUSES)
  status?: RequestStatus;

  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(SERVICE_IDS)
  serviceId?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100000)
  page = 1;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize = 10;
}
