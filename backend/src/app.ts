import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { ApiExceptionFilter } from "./common/api-exception.filter";

/** Shared application factory lets integration tests exercise the real HTTP pipeline. */
export async function createApplication(options: { quiet?: boolean } = {}) {
  const app = await NestFactory.create(AppModule, options.quiet ? { logger: false } : {});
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
