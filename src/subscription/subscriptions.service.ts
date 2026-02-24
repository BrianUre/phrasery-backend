import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../db/prisma.service";
import { Subscription } from "../db/types";

@Injectable()
export class SubscriptionsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<Subscription[]> {
    return this.prisma.subscription.findMany();
  }

  async findOne(id: string): Promise<Subscription | null> {
    return this.prisma.subscription.findUnique({
      where: { id },
    });
  }

  async findByName(name: string): Promise<Subscription | null> {
    return this.prisma.subscription.findUnique({
      where: { name },
    });
  }

  async findByStripeProductId(
    stripeProductId: string,
  ): Promise<Subscription | null> {
    return this.prisma.subscription.findUnique({
      where: { stripe_product_id: stripeProductId },
    });
  }

  async create(data: {
    name: string;
    stripe_product_id?: string | null;
    phraseLength?: number | null;
    phraseCount?: number | null;
  }): Promise<Subscription> {
    return this.prisma.subscription.create({
      data,
    });
  }

  async update(
    id: string,
    data: {
      name?: string;
      stripe_product_id?: string | null;
      phraseLength?: number | null;
      phraseCount?: number | null;
    },
  ): Promise<Subscription> {
    return this.prisma.subscription.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<Subscription> {
    return this.prisma.subscription.delete({
      where: { id },
    });
  }

  /**
   * Gets the effective subscription for a user, prioritizing granted subscriptions.
   * Priority order:
   * 1. Granted subscription (if subscription_granted_by_admin is true)
   * 2. Regular subscription (subscription_tier_id)
   * 3. Basic subscription (null stripe_product_id)
   */
  async getUserEffectiveSubscription(userId: string): Promise<Subscription> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        granted_subscription: true,
        subscription_tier: true,
      },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    if (user.subscription_granted_by_admin && user.granted_subscription) {
      return user.granted_subscription;
    }

    if (user.subscription_tier) {
      return user.subscription_tier;
    }

    const basicSubscription = await this.findByName("basic");
    if (!basicSubscription) {
      throw new NotFoundException("Basic subscription not found");
    }

    return basicSubscription;
  }

  /**
   * Check if a user can add more phrases based on their subscription limits.
   */
  async canAddPhrase(userId: string): Promise<{
    canAdd: boolean;
    currentCount: number;
    maxCount: number | null;
  }> {
    const subscription = await this.getUserEffectiveSubscription(userId);
    const currentCount = await this.prisma.text.count({
      where: { userId },
    });

    if (subscription.phraseCount === null) {
      return { canAdd: true, currentCount, maxCount: null };
    }

    return {
      canAdd: currentCount < subscription.phraseCount,
      currentCount,
      maxCount: subscription.phraseCount,
    };
  }

  /**
   * Get the maximum phrase length for a user's subscription.
   */
  async getMaxPhraseLength(userId: string): Promise<number | null> {
    const subscription = await this.getUserEffectiveSubscription(userId);
    return subscription.phraseLength;
  }
}
