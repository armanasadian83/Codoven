import { Global, Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { AuthController } from "./auth.controller";
import { AuthRepository } from "./auth.repository";
import { AuthService } from "./auth.service";
import { PasswordService } from "./password.service";
import { RateLimiterService } from "./rate-limiter.service";
import { RequestSecurityGuard } from "./security.guard";
import { SessionGuard } from "./session.guard";

@Global()
@Module({
  controllers: [AuthController],
  providers: [AuthRepository, AuthService, PasswordService, RateLimiterService,
    { provide: APP_GUARD, useClass: RequestSecurityGuard },
    { provide: APP_GUARD, useClass: SessionGuard }],
  exports: [AuthRepository, AuthService, PasswordService],
})
export class AuthModule {}
