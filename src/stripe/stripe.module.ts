import { Module } from "@nestjs/common";
import { StripeController } from "./stripe.controller";
import { StripeService } from "./stripe.service";
import { UsersModule } from "../user/users.module";
import { SubscriptionsModule } from "../subscription/subscriptions.module";

@Module({
  imports: [UsersModule, SubscriptionsModule],
  controllers: [StripeController],
  providers: [StripeService],
  exports: [StripeService],
})
export class StripeModule {}
