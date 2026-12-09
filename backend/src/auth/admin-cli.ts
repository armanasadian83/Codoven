import "dotenv/config";
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { createConnection } from "node:net";
import { AppModule } from "../app.module";
import { AuthService } from "./auth.service";
import { isEmail } from "class-validator";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "./password-policy";

function secret(prompt: string): Promise<string> {
  if (!stdin.isTTY || !stdout.isTTY) throw new Error("Use an interactive terminal; password input cannot be piped or passed in arguments.");
  stdout.write(prompt);
  stdin.setRawMode(true);
  stdin.resume();
  stdin.setEncoding("utf8");
  return new Promise((resolve, reject) => {
    let value = "";
    const finish = (error?: Error) => {
      stdin.off("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write("\n");
      if (error) reject(error); else resolve(value);
    };
    const onData = (input: string) => {
      for (const char of input) {
        if (char === "\u0003") { finish(new Error("Cancelled.")); return; }
        if (char === "\r" || char === "\n") { finish(); return; }
        if (char === "\u007f" || char === "\b") value = [...value].slice(0, -1).join("");
        else if (char >= " " && [...value].length <= PASSWORD_MAX_LENGTH) value += char;
      }
    };
    stdin.on("data", onData);
  });
}

async function main() {
  if (!stdin.isTTY || !stdout.isTTY || process.argv.length > 2) throw new Error("Run npm run admin:provision in an interactive terminal, without password arguments or environment variables.");
  if (!process.env.DATABASE_URL?.trim()) {
    const listening = await new Promise<boolean>((resolve) => {
      const socket = createConnection({ port: Number(process.env.PORT ?? 4000), host: process.env.HOST === "0.0.0.0" ? "127.0.0.1" : process.env.HOST ?? "127.0.0.1" });
      const finish = (value: boolean) => { socket.destroy(); resolve(value); };
      socket.once("connect", () => finish(true));
      socket.once("error", () => finish(false));
      socket.setTimeout(1000, () => finish(false));
    });
    if (listening) throw new Error("Stop the API first before opening the same local PGlite database. Then run admin:provision again.");
  }
  stdout.write("Create or restore a local manager account. Existing records with this email become active managers; all their sessions are revoked.\n");
  const prompt = createInterface({ input: stdin, output: stdout });
  const email = (await prompt.question("Email: ")).trim().toLowerCase();
  const name = (await prompt.question("Display name (used for a new account): ")).trim();
  prompt.close();
  if (!isEmail(email) || email.length > 254) throw new Error("Enter a valid email address.");
  if ([...name].length < 2 || [...name].length > 100 || (name.match(/\p{L}/gu)?.length ?? 0) < 2) throw new Error("Display name requires 2–100 characters and at least two letters.");
  const password = await secret(`Password (${PASSWORD_MIN_LENGTH}–${PASSWORD_MAX_LENGTH} characters; hidden): `);
  const confirmation = await secret("Confirm password (hidden): ");
  if ([...password].length < PASSWORD_MIN_LENGTH || [...password].length > PASSWORD_MAX_LENGTH) {
    throw new Error(`Password must contain ${PASSWORD_MIN_LENGTH}–${PASSWORD_MAX_LENGTH} characters.`);
  }
  if (password !== confirmation) throw new Error("Passwords do not match.");
  const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
  try {
    await app.get(AuthService).provisionManager(email, name, password);
    stdout.write("Manager account is ready. Sign in through /admin/login.\n");
  } finally { await app.close(); }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Account provisioning failed.");
  process.exitCode = 1;
});
