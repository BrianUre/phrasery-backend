import { Module } from "@nestjs/common";
import { AdminsController } from "./admins.controller";
import { AdminsService } from "./admins.service";
import { ClerkGuard } from "./guards/clerk.guard";
import { UsersModule } from "../users/users.module";
import { StripeModule } from "../stripe/stripe.module";

@Module({
  imports: [UsersModule, StripeModule],
  controllers: [AdminsController],
  providers: [AdminsService, ClerkGuard],
})
export class AdminsModule {}
