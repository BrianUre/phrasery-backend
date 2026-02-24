import { Module } from "@nestjs/common";
import { TextsController } from "./texts.controller";
import { TextsService } from "./texts.service";
import { UsersModule } from "../users/users.module";
import { SubscriptionsModule } from "../subscriptions/subscriptions.module";

@Module({
  imports: [UsersModule, SubscriptionsModule],
  controllers: [TextsController],
  providers: [TextsService],
  exports: [TextsService],
})
export class TextsModule {}
