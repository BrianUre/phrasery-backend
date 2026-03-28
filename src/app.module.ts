import { Module } from "@nestjs/common";
import { ConfigModule } from "./config/config.module";
import { DbModule } from "./db/db.module";
import { HttpModule } from "./http/http.module";
import { LoggerModule } from "./logger/logger.module";
import { UsersModule } from "./user/users.module";
import { TextsModule } from "./text/texts.module";
import { SubscriptionsModule } from "./subscription/subscriptions.module";
import { StripeModule } from "./stripe/stripe.module";
import { AdminsModule } from "./admin/admins.module";
import { ContactModule } from "./contact/contact.module";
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
    ContactModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
