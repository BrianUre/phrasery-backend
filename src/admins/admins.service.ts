import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { UsersService } from "../users/users.service";
import { StripeService } from "../stripe/stripe.service";
import { PrismaService } from "../db/prisma.service";

@Injectable()
export class AdminsService {
  constructor(
    private readonly usersService: UsersService,
    private readonly stripeService: StripeService,
    private readonly prisma: PrismaService,
  ) {}

  async getAllUsers() {
    return this.usersService.findAll();
  }

  async banUser(canvaUid: string) {
    return this.usersService.banUser(canvaUid);
  }

  async unbanUser(canvaUid: string) {
    return this.usersService.unbanUser(canvaUid);
  }

  async grantPlusSubscription(canvaUid: string) {
    const user = await this.prisma.user.findUnique({
      where: { canva_uid: canvaUid },
      include: {
        subscription_tier: true,
        granted_subscription: true,
      },
    });

    if (!user) {
      throw new NotFoundException(`User with canva_uid ${canvaUid} not found`);
    }

    const currentSubscription =
      user.subscription_granted_by_admin && user.granted_subscription
        ? user.granted_subscription
        : user.subscription_tier;

    if (!currentSubscription || currentSubscription.name !== "basic") {
      throw new BadRequestException(
        `Cannot grant plus subscription. User currently has "${currentSubscription?.name || "unknown"}" subscription. Only users with "basic" subscription can be granted plus.`,
      );
    }

    const plusSubscription = await this.prisma.subscription.findUnique({
      where: { name: "plus" },
    });
    if (!plusSubscription) {
      throw new NotFoundException(
        'Subscription "plus" not found. Ensure subscriptions are seeded.',
      );
    }

    return this.usersService.grantSubscription(canvaUid, plusSubscription.id);
  }

  async revokeGrantedSubscription(canvaUid: string) {
    return this.usersService.revokeGrantedSubscription(canvaUid);
  }

  async cancelSubscription(stripeCustomerId: string) {
    await this.stripeService.cancelSubscriptionImmediately(stripeCustomerId);
  }
}
