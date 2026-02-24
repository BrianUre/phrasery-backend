import { Module } from "@nestjs/common";
import { UsersController } from "./users.controller";
import { UsersService } from "./users.service";
import { CanvaJwtGuard } from "./guards/canva-jwt.guard";

@Module({
  controllers: [UsersController],
  providers: [UsersService, CanvaJwtGuard],
  exports: [UsersService, CanvaJwtGuard],
})
export class UsersModule {}
