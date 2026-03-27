import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../db/prisma.service";
import { ConfigService } from "../config/config.service";
import { User, UserUpdateInput, UserWithSubscriptions } from "../db/types";

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async findAll(): Promise<User[]> {
    return this.prisma.user.findMany({
      include: {
        subscription_tier: true,
        granted_subscription: true,
      },
    });
  }

  async findOne(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { id },
    });
  }

  async findByCanvaUid(canvaUid: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { canva_uid: canvaUid },
    });
  }

  async update(id: string, data: UserUpdateInput): Promise<User> {
    return this.prisma.user.update({
      where: { id },
      data,
    });
  }

  async updateByCanvaUid(canvaUid: string, data: UserUpdateInput): Promise<User> {
    return this.prisma.user.update({
      where: { canva_uid: canvaUid },
      data,
    });
  }

  async delete(id: string): Promise<User> {
    return this.prisma.user.delete({
      where: { id },
    });
  }

  async upsertByCanvaUid(canvaUid: string): Promise<User> {
    const basicSubscription = await this.prisma.subscription.findUnique({
      where: { name: "basic" },
    });
    if (!basicSubscription) {
      throw new NotFoundException(
        'Default subscription "basic" not found. Ensure subscriptions are seeded.',
      );
    }
    return this.prisma.user.upsert({
      where: { canva_uid: canvaUid },
      update: {
        updatedAt: new Date(),
        is_disconnected: false,
      },
      create: {
        canva_uid: canvaUid,
        subscription_tier_id: basicSubscription.id,
      },
    });
  }

  async hasActiveStripeSubscription(canvaUid: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { canva_uid: canvaUid },
      include: { subscription_tier: true },
    });
    if (!user || !user.subscription_tier) return false;
    return user.subscription_tier.name !== "basic";
  }

  async markAsDisconnected(canvaUid: string): Promise<User> {
    return this.prisma.user.update({
      where: { canva_uid: canvaUid },
      data: { is_disconnected: true },
    });
  }

  async deleteByCanvaUid(canvaUid: string): Promise<User> {
    return this.prisma.user.delete({
      where: { canva_uid: canvaUid },
    });
  }

  async findOneWithSubscriptions(id: string): Promise<UserWithSubscriptions | null> {
    return this.prisma.user.findUnique({
      where: { id },
      include: {
        subscription_tier: true,
        granted_subscription: true,
      },
    });
  }

  async findByCanvaUidWithSubscriptions(
    canvaUid: string,
  ): Promise<UserWithSubscriptions | null> {
    return this.prisma.user.findUnique({
      where: { canva_uid: canvaUid },
      include: {
        subscription_tier: true,
        granted_subscription: true,
      },
    });
  }

  async banUser(canvaUid: string): Promise<User> {
    const user = await this.findByCanvaUid(canvaUid);
    if (!user) {
      throw new NotFoundException(`User with canva_uid ${canvaUid} not found`);
    }

    return this.updateByCanvaUid(canvaUid, {
      is_banned: true,
    });
  }

  async unbanUser(canvaUid: string): Promise<User> {
    const user = await this.findByCanvaUid(canvaUid);
    if (!user) {
      throw new NotFoundException(`User with canva_uid ${canvaUid} not found`);
    }

    return this.updateByCanvaUid(canvaUid, {
      is_banned: false,
    });
  }

  async grantSubscription(canvaUid: string, subscriptionId: string): Promise<User> {
    const user = await this.findByCanvaUid(canvaUid);
    if (!user) {
      throw new NotFoundException(`User with canva_uid ${canvaUid} not found`);
    }

    return this.updateByCanvaUid(canvaUid, {
      subscription_granted_by_admin: true,
      granted_subscription: {
        connect: { id: subscriptionId },
      },
    });
  }

  async generateDatevNumberForUser(canvaUid: string): Promise<number> {
    const rangeStart = this.configService.datevRangeStart;
    const rangeEnd = this.configService.datevRangeEnd;

    const lastUser = await this.prisma.user.findFirst({
      where: { datev_number: { not: null } },
      orderBy: { datev_number: "desc" },
    });

    const nextNumber = (lastUser?.datev_number ?? rangeStart - 1) + 1;

    if (nextNumber > rangeEnd) {
      throw new Error(
        `DATEV debtor number range exhausted (${rangeStart}–${rangeEnd})`,
      );
    }

    const updated = await this.prisma.user.update({
      where: { canva_uid: canvaUid },
      data: { datev_number: nextNumber },
    });

    return updated.datev_number!;
  }

  async revokeGrantedSubscription(canvaUid: string): Promise<User> {
    const user = await this.findByCanvaUid(canvaUid);
    if (!user) {
      throw new NotFoundException(`User with canva_uid ${canvaUid} not found`);
    }

    return this.updateByCanvaUid(canvaUid, {
      subscription_granted_by_admin: false,
      granted_subscription: {
        disconnect: true,
      },
    });
  }
}
