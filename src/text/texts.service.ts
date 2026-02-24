import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { PrismaService } from "../db/prisma.service";
import { Text, Subscription } from "../db/types";

@Injectable()
export class TextsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllByUserId(userId: string, search?: string): Promise<Text[]> {
    const where: any = { userId };

    if (search) {
      where.content = {
        contains: search,
        mode: "insensitive",
      };
    }

    return this.prisma.text.findMany({
      where,
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  async findOne(id: string): Promise<Text | null> {
    return this.prisma.text.findUnique({
      where: { id },
    });
  }

  async findOneByIdAndUserId(id: string, userId: string): Promise<Text | null> {
    return this.prisma.text.findFirst({
      where: { id, userId },
    });
  }

  async create(
    userId: string,
    content: string,
    effectiveSubscription: Subscription,
  ): Promise<Text> {
    await this.validatePhraseLimits(userId, content, effectiveSubscription);

    return this.prisma.text.create({
      data: {
        userId,
        content,
      },
    });
  }

  async update(
    id: string,
    userId: string,
    content: string,
    effectiveSubscription: Subscription,
  ): Promise<Text> {
    const text = await this.findOneByIdAndUserId(id, userId);
    if (!text) {
      throw new NotFoundException(`Text with ID ${id} not found`);
    }

    this.validatePhraseLength(content, effectiveSubscription);

    return this.prisma.text.update({
      where: { id },
      data: { content },
    });
  }

  async delete(id: string, userId: string): Promise<Text> {
    const text = await this.findOneByIdAndUserId(id, userId);
    if (!text) {
      throw new NotFoundException(`Text with ID ${id} not found`);
    }

    return this.prisma.text.delete({
      where: { id },
    });
  }

  async countByUserId(userId: string): Promise<number> {
    return this.prisma.text.count({
      where: { userId },
    });
  }

  private async validatePhraseLimits(
    userId: string,
    content: string,
    subscription: Subscription,
  ): Promise<void> {
    this.validatePhraseLength(content, subscription);
    await this.validatePhraseCount(userId, subscription);
  }

  private validatePhraseLength(
    content: string,
    subscription: Subscription,
  ): void {
    if (
      subscription.phraseLength !== null &&
      content.length > subscription.phraseLength
    ) {
      throw new ForbiddenException(
        `Phrase exceeds maximum length of ${subscription.phraseLength} characters for your subscription tier. ` +
          `Upgrade to a higher tier for longer phrases.`,
      );
    }
  }

  private async validatePhraseCount(
    userId: string,
    subscription: Subscription,
  ): Promise<void> {
    if (subscription.phraseCount === null) {
      return;
    }

    const currentCount = await this.countByUserId(userId);
    if (currentCount >= subscription.phraseCount) {
      throw new ForbiddenException(
        `You have reached the maximum of ${subscription.phraseCount} phrases for your subscription tier. ` +
          `Upgrade to a higher tier for more phrases.`,
      );
    }
  }
}
