import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { ApiExceptionFilter } from "./common/api-exception.filter";
import type { NestExpressApplication } from "@nestjs/platform-express";
import helmet from "helmet";

/** Shared application factory lets integration tests exercise the real HTTP pipeline. */
export async function createApplication(options: { quiet?: boolean } = {}) {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false, ...(options.quiet ? { logger: false as const } : {}) });
  app.use(helmet({ strictTransportSecurity: process.env.NODE_ENV === "production" ? { maxAge: 31536000, includeSubDomains: true } : false }));
  app.use((_request: unknown, response: { setHeader: (name: string, value: string) => void }, next: () => void) => {
    response.setHeader("Cache-Control", "private, no-store");
    response.setHeader("Vary", "Cookie, Origin");
    next();
  });
  app.useBodyParser("json", { limit: "32kb", strict: true, inflate: false });
  app.setGlobalPrefix("api/v1");
  app.useGlobalPipes(new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
    stopAtFirstError: true,
  }));
  app.useGlobalFilters(new ApiExceptionFilter());
  return app;
}
