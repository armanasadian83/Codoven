import "dotenv/config";
import { createApplication } from "./app";

async function bootstrap() {
  const port = Number(process.env.PORT ?? 4000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT must be between 1 and 65535.");
  const app = await createApplication();
  app.enableShutdownHooks();
  await app.listen(port, process.env.HOST ?? "127.0.0.1");
}

bootstrap().catch((error: unknown) => {
  console.error("The Codoven API could not start.", error);
  process.exitCode = 1;
});
