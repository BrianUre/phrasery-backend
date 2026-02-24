import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from "@nestjs/common";
import { TextsService } from "./texts.service";
import { SubscriptionsService } from "../subscriptions/subscriptions.service";
import { UsersService } from "../users/users.service";
import { CanvaJwtGuard } from "../users/guards/canva-jwt.guard";
import { CanvaUserDecorator } from "../common/decorators/canva-user.decorator";
import { CanvaUser } from "../users/guards/canva-jwt.guard";
import { CreateTextDto } from "./dto/create-text.dto";
import { UpdateTextDto } from "./dto/update-text.dto";

@Controller("texts")
@UseGuards(CanvaJwtGuard)
export class TextsController {
  constructor(
    private readonly textsService: TextsService,
    private readonly subscriptionsService: SubscriptionsService,
    private readonly usersService: UsersService,
  ) {}

  @Get()
  async findAll(
    @CanvaUserDecorator() canvaUser: CanvaUser,
    @Query("search") search?: string,
  ) {
    const user = await this.usersService.findByCanvaUid(canvaUser.userId);
    if (!user) {
      return [];
    }

    const texts = await this.textsService.findAllByUserId(user.id, search);

    return texts.map((text) => ({
      id: text.id,
      content: text.content,
      createdAt: text.createdAt.toISOString(),
      updatedAt: text.updatedAt.toISOString(),
    }));
  }

  @Post()
  async create(
    @CanvaUserDecorator() canvaUser: CanvaUser,
    @Body() createTextDto: CreateTextDto,
  ) {
    const user = await this.usersService.upsertByCanvaUid(canvaUser.userId);
    const subscription = await this.subscriptionsService.getUserEffectiveSubscription(user.id);

    const text = await this.textsService.create(
      user.id,
      createTextDto.content,
      subscription,
    );

    return {
      id: text.id,
      content: text.content,
      createdAt: text.createdAt.toISOString(),
      updatedAt: text.updatedAt.toISOString(),
    };
  }

  @Patch(":id")
  async update(
    @CanvaUserDecorator() canvaUser: CanvaUser,
    @Param("id") id: string,
    @Body() updateTextDto: UpdateTextDto,
  ) {
    const user = await this.usersService.findByCanvaUid(canvaUser.userId);
    if (!user) {
      throw new Error("User not found");
    }

    const subscription = await this.subscriptionsService.getUserEffectiveSubscription(user.id);

    const text = await this.textsService.update(
      id,
      user.id,
      updateTextDto.content,
      subscription,
    );

    return {
      id: text.id,
      content: text.content,
      createdAt: text.createdAt.toISOString(),
      updatedAt: text.updatedAt.toISOString(),
    };
  }

  @Delete(":id")
  async delete(
    @CanvaUserDecorator() canvaUser: CanvaUser,
    @Param("id") id: string,
  ) {
    const user = await this.usersService.findByCanvaUid(canvaUser.userId);
    if (!user) {
      throw new Error("User not found");
    }

    await this.textsService.delete(id, user.id);

    return { success: true };
  }
}
