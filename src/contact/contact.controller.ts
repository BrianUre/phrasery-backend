import { Controller, Post, Body, UseGuards } from "@nestjs/common";
import { ContactService } from "./contact.service";
import { ContactDto } from "./dto/contact.dto";
import { CanvaJwtGuard, CanvaUser } from "../user/guards/canva-jwt.guard";
import { CanvaUserDecorator } from "../common/decorators/canva-user.decorator";

@Controller("contact")
export class ContactController {
  constructor(private readonly contactService: ContactService) {}

  @Post()
  @UseGuards(CanvaJwtGuard)
  async submitContactForm(
    @Body() dto: ContactDto,
    @CanvaUserDecorator() canvaUser: CanvaUser,
  ): Promise<{ message: string }> {
    return this.contactService.submitContactForm(dto, canvaUser.userId);
  }
}
