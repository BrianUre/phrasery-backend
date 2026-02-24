import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  Logger,
} from "@nestjs/common";
import { Request } from "express";
import { createClerkClient } from "@clerk/clerk-sdk-node";
import { ConfigService } from "../../config/config.service";

export interface ClerkUser {
  userId: string;
  sessionId: string | undefined;
}

@Injectable()
export class ClerkGuard implements CanActivate {
  private readonly logger = new Logger(ClerkGuard.name);
  private readonly clerkClient;

  constructor(private readonly configService: ConfigService) {
    const secretKey = this.configService.clerkSecretKey;
    if (!secretKey) {
      throw new Error("CLERK_SECRET_KEY is required");
    }

    this.clerkClient = createClerkClient({
      secretKey,
    });
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractTokenFromHeader(request);

    if (!token) {
      throw new UnauthorizedException("Missing Authorization header");
    }

    try {
      const payload = await this.clerkClient.verifyToken(token);

      if (!payload) {
        throw new UnauthorizedException("Invalid token");
      }

      const userId = payload.sub || payload.userId;
      const sessionId = payload.sid || payload.sessionId;

      if (!userId) {
        throw new UnauthorizedException("Token missing user ID");
      }

      (request as any).clerk = {
        userId: userId,
        sessionId: sessionId,
      };

      return true;
    } catch (error) {
      this.logger.error("Clerk authentication failed", error);
      throw new UnauthorizedException("Authentication failed");
    }
  }

  private extractTokenFromHeader(request: Request): string | null {
    const authHeader = request.headers.authorization;
    if (!authHeader) {
      return null;
    }

    const bearerMatch = authHeader.match(/^Bearer\s+([^\s]+)$/i);
    if (!bearerMatch) {
      return null;
    }

    return bearerMatch[1];
  }
}
