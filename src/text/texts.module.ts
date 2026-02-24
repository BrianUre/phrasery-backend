import { Module } from "@nestjs/common";
import { TextsController } from "./texts.controller";
import { TextsService } from "./texts.service";
import { UsersModule } from "../user/users.module";
import { SubscriptionsModule } from "../subscription/subscriptions.module";

@Module({
  imports: [UsersModule, SubscriptionsModule],
  controllers: [TextsController],
  providers: [TextsService],
  exports: [TextsService],
})
export class TextsModule {}
