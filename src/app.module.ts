import { Module } from "@nestjs/common";
import { ConfigModule } from "./config/config.module";
import { DbModule } from "./db/db.module";
import { HttpModule } from "./http/http.module";
import { LoggerModule } from "./logger/logger.module";
import { UsersModule } from "./users/users.module";
import { TextsModule } from "./texts/texts.module";
import { SubscriptionsModule } from "./subscriptions/subscriptions.module";
import { StripeModule } from "./stripe/stripe.module";
import { AdminsModule } from "./admins/admins.module";
import { AppController } from "./app.controller";

@Module({
  imports: [
    ConfigModule,
    DbModule,
    HttpModule,
    LoggerModule,
    UsersModule,
    TextsModule,
    SubscriptionsModule,
    StripeModule,
    AdminsModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
