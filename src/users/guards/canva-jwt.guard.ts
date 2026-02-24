import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  Logger,
} from "@nestjs/common";
import { Request } from "express";
import jwt from "jsonwebtoken";
import { JwksClient, SigningKeyNotFoundError } from "jwks-rsa";
import { ConfigService } from "../../config/config.service";

const CANVA_BASE_URL = "https://api.canva.com";
const PUBLIC_KEY_DEFAULT_EXPIRY_MS = 60 * 60 * 1_000; // 60 minutes
const PUBLIC_KEY_DEFAULT_FETCH_TIMEOUT_MS = 30 * 1_000; // 30 seconds
const JWT_CLOCK_TOLERANCE_SECONDS = 60; // Allow 60 seconds clock skew

type CanvaJwt = Omit<jwt.Jwt, "payload"> & {
  payload: {
    aud?: string;
    userId?: string;
    brandId?: string;
  };
};

export interface CanvaUser {
  appId: string;
  userId: string;
  brandId: string;
}

@Injectable()
export class CanvaJwtGuard implements CanActivate {
  private readonly logger = new Logger(CanvaJwtGuard.name);
  private readonly jwksClient: JwksClient;

  constructor(private readonly configService: ConfigService) {
    const appId = this.configService.canvaAppId;
    if (!appId) {
      throw new Error("CANVA_APP_ID is required");
    }

    this.jwksClient = new JwksClient({
      cache: true,
      cacheMaxAge: PUBLIC_KEY_DEFAULT_EXPIRY_MS,
      timeout: PUBLIC_KEY_DEFAULT_FETCH_TIMEOUT_MS,
      rateLimit: true,
      jwksUri: `${CANVA_BASE_URL}/rest/v1/apps/${appId}/jwks`,
    });
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractTokenFromHeader(request);

    if (!token) {
      throw new UnauthorizedException("Missing Authorization header");
    }

    // Test mode: accept test tokens when ALLOW_TEST_TOKENS=true
    if (this.configService.allowTestTokens && token.startsWith("test:")) {
      const testUser = this.parseTestToken(token);
      if (testUser) {
        (request as any).canva = testUser;
        return true;
      }
      throw new UnauthorizedException("Invalid test token format");
    }

    try {
      const unverifiedDecodedToken = jwt.decode(token, {
        complete: true,
      });

      if (!unverifiedDecodedToken?.header?.kid) {
        this.logger.error("Token missing 'kid' claim header");
        throw new UnauthorizedException("Invalid token format");
      }

      const key = await this.jwksClient.getSigningKey(
        unverifiedDecodedToken.header.kid,
      );
      const publicKey = key.getPublicKey();
      const verifiedToken = jwt.verify(token, publicKey, {
        audience: this.configService.canvaAppId,
        complete: true,
        clockTolerance: JWT_CLOCK_TOLERANCE_SECONDS,
      }) as CanvaJwt;

      const { payload } = verifiedToken;

      if (!payload.userId || !payload.brandId || !payload.aud) {
        this.logger.error("Token missing required fields in payload");
        throw new UnauthorizedException("Invalid token payload");
      }

      (request as any).canva = {
        appId: payload.aud,
        brandId: payload.brandId,
        userId: payload.userId,
      };

      return true;
    } catch (error) {
      if (error instanceof SigningKeyNotFoundError) {
        this.logger.error("Public key not found", error.stack);
        throw new UnauthorizedException(
          "Public key not found. Ensure you have the correct App_ID set",
        );
      }

      if (error instanceof jwt.JsonWebTokenError) {
        this.logger.error("Invalid token", error.stack);
        throw new UnauthorizedException("Token is invalid");
      }

      if (error instanceof jwt.TokenExpiredError) {
        this.logger.error("Token expired", error.stack);
        throw new UnauthorizedException("Token expired");
      }

      if (error instanceof UnauthorizedException) {
        throw error;
      }

      this.logger.error("JWT validation error", error);
      throw new UnauthorizedException("Authentication failed");
    }
  }

  private parseTestToken(token: string): CanvaUser | null {
    if (!token.startsWith("test:")) {
      return null;
    }

    const parts = token.substring(5).split(":");

    if (parts.length !== 3) {
      return null;
    }

    const [userId, brandId, appId] = parts;

    if (!userId || !brandId || !appId) {
      return null;
    }

    if (appId !== this.configService.canvaAppId) {
      return null;
    }

    return {
      appId,
      brandId,
      userId,
    };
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

    const token = bearerMatch[1];
    if (!this.looksLikeJWT(token)) {
      return null;
    }

    return token;
  }

  private looksLikeJWT(token: string): boolean {
    if (this.configService.allowTestTokens && token.startsWith("test:")) {
      return true;
    }
    return /^[a-z0-9+/\-_=.]+$/i.test(token);
  }
}
