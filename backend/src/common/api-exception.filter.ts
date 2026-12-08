import {
  ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger,
} from "@nestjs/common";

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse();
    const parser = error as { status?: number; type?: string };
    if (parser.status === 413 || parser.type === "entity.too.large") {
      response.status(413).json({ statusCode: 413, message: "حجم اطلاعات درخواست بیش از حد مجاز است." });
      return;
    }
    if (parser.type === "entity.parse.failed") {
      response.status(400).json({ statusCode: 400, message: "قالب JSON معتبر نیست." });
      return;
    }
    if (parser.status === 415) {
      response.status(415).json({ statusCode: 415, message: "قالب یا فشرده‌سازی اطلاعات پشتیبانی نمی‌شود." });
      return;
    }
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
