import {
  Controller,
  Post,
  UseGuards,
  InternalServerErrorException,
} from "@nestjs/common";
import { UsersService } from "./users.service";
import { CanvaJwtGuard } from "./guards/canva-jwt.guard";
import { CanvaUserDecorator } from "../common/decorators/canva-user.decorator";
import { CanvaUser } from "./guards/canva-jwt.guard";

@Controller("user")
@UseGuards(CanvaJwtGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post("webhook/disconnect")
  async handleDisconnect(@CanvaUserDecorator() canvaUser: CanvaUser) {
    const user = await this.usersService.findByCanvaUid(canvaUser.userId);
    if (!user) {
      return { type: "SUCCESS" };
    }

    const hasActiveSub = await this.usersService.hasActiveStripeSubscription(canvaUser.userId);
    if (hasActiveSub) {
      await this.usersService.markAsDisconnected(canvaUser.userId);
    } else {
      await this.usersService.deleteByCanvaUid(canvaUser.userId);
    }

    return { type: "SUCCESS" };
  }

  @Post("login")
  async login(@CanvaUserDecorator() canvaUser: CanvaUser) {
    const user = await this.usersService.upsertByCanvaUid(canvaUser.userId);

    const userWithSubscriptions =
      await this.usersService.findOneWithSubscriptions(user.id);

    if (!userWithSubscriptions) {
      throw new InternalServerErrorException("User not found after upsert");
    }

    return {
      id: userWithSubscriptions.id,
      canva_uid: userWithSubscriptions.canva_uid,
      name: userWithSubscriptions.name,
      email: userWithSubscriptions.email,
      stripe_customer_id: userWithSubscriptions.stripe_customer_id,
      subscription_tier_id: userWithSubscriptions.subscription_tier_id,
      subscription_tier: userWithSubscriptions.subscription_tier
        ? {
            id: userWithSubscriptions.subscription_tier.id,
            name: userWithSubscriptions.subscription_tier.name,
            stripe_product_id:
              userWithSubscriptions.subscription_tier.stripe_product_id,
            phraseLength: userWithSubscriptions.subscription_tier.phraseLength,
            phraseCount: userWithSubscriptions.subscription_tier.phraseCount,
          }
        : null,
      is_banned: userWithSubscriptions.is_banned,
      subscription_granted_by_admin:
        userWithSubscriptions.subscription_granted_by_admin,
      granted_subscription_id: userWithSubscriptions.granted_subscription_id,
      granted_subscription: userWithSubscriptions.granted_subscription
        ? {
            id: userWithSubscriptions.granted_subscription.id,
            name: userWithSubscriptions.granted_subscription.name,
            stripe_product_id:
              userWithSubscriptions.granted_subscription.stripe_product_id,
            phraseLength:
              userWithSubscriptions.granted_subscription.phraseLength,
            phraseCount: userWithSubscriptions.granted_subscription.phraseCount,
          }
        : null,
      createdAt: userWithSubscriptions.createdAt.toISOString(),
      updatedAt: userWithSubscriptions.updatedAt.toISOString(),
    };
  }
}
