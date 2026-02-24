import { Controller, Get, Post, Param, UseGuards } from "@nestjs/common";
import { AdminsService } from "./admins.service";
import { ClerkGuard } from "./guards/clerk.guard";

@Controller("admin")
@UseGuards(ClerkGuard)
export class AdminsController {
  constructor(private readonly adminsService: AdminsService) {}

  @Get("get-all-users")
  async getUsers() {
    return this.adminsService.getAllUsers();
  }

  @Post("ban-user/:canvaUid")
  async banUser(@Param("canvaUid") canvaUid: string) {
    return this.adminsService.banUser(canvaUid);
  }

  @Post("unban-user/:canvaUid")
  async unbanUser(@Param("canvaUid") canvaUid: string) {
    return this.adminsService.unbanUser(canvaUid);
  }

  @Post("grant-plus-subscription/:canvaUid")
  async grantPlusSubscription(@Param("canvaUid") canvaUid: string) {
    return this.adminsService.grantPlusSubscription(canvaUid);
  }

  @Post("revoke-granted-subscription/:canvaUid")
  async revokeGrantedSubscription(@Param("canvaUid") canvaUid: string) {
    return this.adminsService.revokeGrantedSubscription(canvaUid);
  }

  @Post("cancel-user-subscription/:stripeCustomerId")
  async cancelSubscription(
    @Param("stripeCustomerId") stripeCustomerId: string,
  ) {
    await this.adminsService.cancelSubscription(stripeCustomerId);
    return { message: "Subscription cancelled successfully" };
  }
}
