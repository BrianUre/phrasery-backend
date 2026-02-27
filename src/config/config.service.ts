import { Injectable } from "@nestjs/common";
import { ConfigService as NestConfigService } from "@nestjs/config";

@Injectable()
export class ConfigService {
  constructor(private nestConfigService: NestConfigService) {
    this.validateRequiredEnvVars();
  }

  get dbUrl(): string {
    return this.nestConfigService.get<string>("DATABASE_URL") || "";
  }

  get canvaAppId(): string {
    return this.nestConfigService.get<string>("CANVA_APP_ID") || "";
  }

  get stripeSecretKey(): string {
    return this.nestConfigService.get<string>("STRIPE_SECRET_KEY") || "";
  }

  get stripeProductIdPlus(): string {
    return this.nestConfigService.get<string>("STRIPE_PRODUCT_ID_PLUS") || "";
  }

  get stripeWebhookSecret(): string {
    return this.nestConfigService.get<string>("STRIPE_WEBHOOK_SECRET") || "";
  }

  get clerkPublishableKey(): string {
    return this.nestConfigService.get<string>("CLERK_PUBLISHABLE_KEY") || "";
  }

  get clerkSecretKey(): string {
    return this.nestConfigService.get<string>("CLERK_SECRET_KEY") || "";
  }

  get port(): number {
    return this.nestConfigService.get<number>("PORT") || 3000;
  }

  get nodeEnv(): string {
    return this.nestConfigService.get<string>("NODE_ENV") || "development";
  }

  get allowTestTokens(): boolean {
    return this.nestConfigService.get<string>("ALLOW_TEST_TOKENS") === "true";
  }

  get adminDashboardUrl(): string {
    return (
      this.nestConfigService.get<string>("ADMIN_DASHBOARD_URL") ||
      "http://localhost:3001"
    );
  }

  get ssl(): boolean {
    return this.nestConfigService.get<string>("SSL") === "true";
  }

  get sslCertPath(): string | undefined {
    return this.nestConfigService.get<string>("SSL_CERT") || undefined;
  }

  get sslKeyPath(): string | undefined {
    return this.nestConfigService.get<string>("SSL_PRIV_KEY") || undefined;
  }

  private validateRequiredEnvVars(): void {
    const requiredVars = [
      "DATABASE_URL",
      "CANVA_APP_ID",
      "STRIPE_SECRET_KEY",
      "STRIPE_PRODUCT_ID_PLUS",
      "STRIPE_WEBHOOK_SECRET",
      "CLERK_PUBLISHABLE_KEY",
      "CLERK_SECRET_KEY",
    ];

    const missing: string[] = [];

    for (const varName of requiredVars) {
      const value = this.nestConfigService.get<string>(varName);
      if (!value) {
        missing.push(varName);
      }
    }

    if (missing.length > 0) {
      throw new Error(
        `Missing required environment variables: ${missing.join(", ")}`,
      );
    }
  }
}
