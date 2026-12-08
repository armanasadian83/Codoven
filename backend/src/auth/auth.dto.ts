import { Transform } from "class-transformer";
import { IsEmail, IsString, Length, MaxLength } from "class-validator";
import { email } from "../common/transforms";

export class LoginDto {
  @Transform(email)
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @Length(1, 128)
  password!: string;
}

export class ChangePasswordDto {
  @IsString()
  @Length(1, 128)
  currentPassword!: string;

  @IsString()
  @Length(12, 128, { message: "رمز عبور باید بین ۱۲ تا ۱۲۸ نویسه باشد." })
  newPassword!: string;
}
