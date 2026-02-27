import { readFileSync } from "fs";
import { resolve } from "path";
import { NestFactory } from "@nestjs/core";
import { ValidationPipe, Logger } from "@nestjs/common";
import { Request, Response, NextFunction } from "express";
import { AppModule } from "./app.module";
import { ConfigService } from "./config/config.service";

const ROUTE_COLORS: Record<string, string> = {
  "/api/user": "\x1b[34m",      // Blue
  "/api/admin": "\x1b[32m",     // Green
  "/api/stripe": "\x1b[33m",    // Yellow
  "/api/text": "\x1b[35m",      // Magenta
  "/api/subscription": "\x1b[36m", // Cyan
};
const RESET = "\x1b[0m";
const DEFAULT_COLOR = "\x1b[37m"; // White

function getRouteColor(url: string): string {
  for (const [route, color] of Object.entries(ROUTE_COLORS)) {
    if (url.startsWith(route)) {
      return color;
    }
  }
  return DEFAULT_COLOR;
}

function getStatusColor(statusCode: number): string {
  if (statusCode >= 500) return "\x1b[31m"; // Red
  if (statusCode >= 400) return "\x1b[33m"; // Yellow
  if (statusCode >= 300) return "\x1b[36m"; // Cyan
  if (statusCode >= 200) return "\x1b[32m"; // Green
  return DEFAULT_COLOR;
}

async function bootstrap() {
  const useSsl =
    process.env.SSL === "true" &&
    process.env.SSL_CERT &&
    process.env.SSL_PRIV_KEY;

  const httpsOptions = useSsl
    ? {
        key: readFileSync(
          resolve(process.cwd(), process.env.SSL_PRIV_KEY as string),
        ),
        cert: readFileSync(
          resolve(process.cwd(), process.env.SSL_CERT as string),
        ),
      }
    : undefined;

  const app = await NestFactory.create(AppModule, {
    rawBody: true,
    logger: ["log", "error", "warn", "debug", "verbose"],
    ...(httpsOptions && { httpsOptions }),
  });

  const configService = app.get(ConfigService);
  const logger = new Logger("Bootstrap");

  app.setGlobalPrefix("api");

  app.use((req: Request, res: Response, next: NextFunction) => {
    const { method, originalUrl } = req;
    const start = Date.now();

    res.on("finish", () => {
      const { statusCode } = res;
      const duration = Date.now() - start;
      const routeColor = getRouteColor(originalUrl);
      const statusColor = getStatusColor(statusCode);
      logger.log(
        `${routeColor}${method} ${originalUrl}${RESET} ${statusColor}${statusCode}${RESET} - ${duration}ms`,
      );
    });

    next();
  });

  app.enableCors({
    origin: true,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const port = configService.port;
  await app.listen(port);

  const protocol = configService.ssl ? "https" : "http";
  logger.log(`Phrasery backend is running on: ${protocol}://localhost:${port}`);
}

bootstrap();
