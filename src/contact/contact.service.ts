import { Injectable } from "@nestjs/common";
import { EmailService } from "../email/email.service";
import { ContactDto } from "./dto/contact.dto";

@Injectable()
export class ContactService {
  constructor(private readonly emailService: EmailService) {}

  async submitContactForm(
    dto: ContactDto,
    canvaUserId: string,
  ): Promise<{ message: string }> {
    await this.emailService.sendContactNotification({
      name: dto.name,
      email: dto.email,
      subject: dto.subject,
      message: dto.message,
      canvaUserId,
    });
    return { message: "Your message has been sent successfully." };
  }
}
