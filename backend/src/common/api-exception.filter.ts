import {
  ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger,
} from "@nestjs/common";

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse();
    if (error instanceof HttpException) {
      const body = error.getResponse();
      const message = typeof body === "string" ? body : (body as { message?: unknown }).message;
      response.status(error.getStatus()).json({
        statusCode: error.getStatus(),
        message: message ?? "درخواست قابل پردازش نیست.",
      });
      return;
    }
    this.logger.error(error instanceof Error ? error.stack : "Unknown API error");
    response.status(500).json({ statusCode: 500, message: "خطایی در پردازش درخواست رخ داد." });
  }
}
