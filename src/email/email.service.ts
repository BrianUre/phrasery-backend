import { Injectable, Logger } from "@nestjs/common";
import { Resend } from "resend";
import { ConfigService } from "../config/config.service";

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly resend: Resend | null;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.resendApiKey;
    this.resend = apiKey ? new Resend(apiKey) : null;
    if (!this.resend) {
      this.logger.warn("RESEND_API_KEY not set — email sending is disabled");
    }
  }

  async sendContactNotification(params: {
    name: string;
    email: string;
    subject: string;
    message: string;
    canvaUserId: string;
  }): Promise<void> {
    if (!this.resend) {
      throw new Error(
        "Email service is not configured (missing RESEND_API_KEY)",
      );
    }

    const contactEmail = this.configService.contactEmail;
    if (!contactEmail) {
      throw new Error("CONTACT_EMAIL is not configured");
    }

    const fromEmail = this.configService.resendFromEmail;
    if (!fromEmail) {
      throw new Error("RESEND_FROM_EMAIL is not configured");
    }

    await this.resend.emails.send({
      from: fromEmail,
      to: contactEmail,
      subject: `[Contact Form] ${params.subject}`,
      html: `<p><strong>From:</strong> ${params.name} (${params.email})</p>
             <p><strong>Canva User ID:</strong> ${params.canvaUserId}</p>
             <p><strong>Subject:</strong> ${params.subject}</p>
             <hr/>
             <p>${params.message}</p>`,
    });

    await this.resend.emails.send({
      from: fromEmail,
      to: params.email,
      subject: "We received your message",
      html: `<p>Hi ${params.name},</p>
             <p>Thank you for reaching out. We received your message regarding "<strong>${params.subject}</strong>" and will get back to you as soon as possible.</p>
             <p>Best regards,<br/>The Kreavisia Team</p>`,
    });
  }
}
