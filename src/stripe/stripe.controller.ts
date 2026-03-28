import {
  Controller,
  Post,
  Get,
  Headers,
  RawBodyRequest,
  UseGuards,
  Req,
  BadRequestException,
  NotFoundException,
  Query,
} from "@nestjs/common";
import { Request } from "express";
import { StripeService } from "./stripe.service";
import { ConfigService } from "../config/config.service";
import { UsersService } from "../user/users.service";
import { SubscriptionsService } from "../subscription/subscriptions.service";
import { CanvaJwtGuard } from "../user/guards/canva-jwt.guard";
import { CanvaUserDecorator } from "../common/decorators/canva-user.decorator";
import { CanvaUser } from "../user/guards/canva-jwt.guard";
import Stripe from "stripe";

@Controller("stripe")
export class StripeController {
  constructor(
    private readonly stripeService: StripeService,
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
    private readonly subscriptionsService: SubscriptionsService,
  ) {}

  @Post("webhook")
  async handleWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers("stripe-signature") signature: string,
  ) {
    const webhookSecret = this.configService.stripeWebhookSecret;
    const rawBody = req.rawBody;

    if (!rawBody) {
      throw new BadRequestException(
        "Raw body is required for Stripe webhook verification",
      );
    }

    let event: Stripe.Event;

    try {
      const stripe = new Stripe(this.configService.stripeSecretKey, {
        apiVersion: "2023-10-16",
      });
      event = stripe.webhooks.constructEvent(
        rawBody,
        signature,
        webhookSecret,
      ) as Stripe.Event;
    } catch (err: any) {
      throw new BadRequestException(
        `Webhook signature verification failed: ${err.message}`,
      );
    }

    await this.stripeService.handleWebhookEvent(event);

    return { received: true };
  }

  @Get("checkout-session")
  async getCheckoutSession(@Query("session_id") sessionId: string) {
    const session = await this.stripeService.getCheckoutSession(sessionId);
    console.log(session);
    return session;
  }

  @Post("create-plus-checkout-session")
  @UseGuards(CanvaJwtGuard)
  async createCheckoutSession(@CanvaUserDecorator() canvaUser: CanvaUser) {
    const user = await this.usersService.findByCanvaUid(canvaUser.userId);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    const effectiveSubscription =
      await this.subscriptionsService.getUserEffectiveSubscription(user.id);
    if (effectiveSubscription.name !== "basic") {
      const adminDashboardUrl = this.configService.adminDashboardUrl;
      return {
        url: `${adminDashboardUrl}/phrasery/stripe/subscription/already-subscribed`,
      };
    }

    const plusSubscription = await this.subscriptionsService.findByName("plus");
    if (!plusSubscription) {
      throw new NotFoundException("Plus subscription not found");
    }

    const customer = await this.stripeService.createOrGetCustomer(
      user.email || null,
      user.name || null,
      canvaUser.userId,
    );

    const session = await this.stripeService.createCheckoutSession(
      customer.id,
      plusSubscription.id,
      user.id,
    );

    return { url: session.url };
  }

  @Post("cancel-subscription")
  @UseGuards(CanvaJwtGuard)
  async cancelSubscription(@CanvaUserDecorator() canvaUser: CanvaUser) {
    const user = await this.usersService.findByCanvaUid(canvaUser.userId);

    if (!user || !user.stripe_customer_id) {
      throw new NotFoundException("No active subscription found");
    }

    const subscription = await this.stripeService.cancelSubscription(
      user.stripe_customer_id,
    );

    return {
      status: true,
      code: 200,
      message: "Subscription scheduled for cancellation at period end",
      data: {
        subscription_id: subscription.id,
        status: subscription.status,
        cancel_at_period_end: subscription.cancel_at_period_end,
      },
    };
  }

  @Post("restore-subscription")
  @UseGuards(CanvaJwtGuard)
  async restoreSubscription(@CanvaUserDecorator() canvaUser: CanvaUser) {
    const user = await this.usersService.findByCanvaUid(canvaUser.userId);

    if (!user || !user.stripe_customer_id) {
      throw new NotFoundException("No active subscription found");
    }

    const subscription = await this.stripeService.restoreSubscription(
      user.stripe_customer_id,
    );

    return {
      status: true,
      code: 200,
      message: "Subscription restored successfully",
      data: {
        subscription_id: subscription.id,
        status: subscription.status,
        cancel_at_period_end: subscription.cancel_at_period_end,
      },
    };
  }

  @Get("manage-subscription-url")
  @UseGuards(CanvaJwtGuard)
  async getManageSubscriptionUrl(@CanvaUserDecorator() canvaUser: CanvaUser) {
    const user = await this.usersService.findByCanvaUidWithSubscriptions(
      canvaUser.userId,
    );

    if (!user) {
      throw new NotFoundException("User not found");
    }

    const adminDashboardUrl = this.configService.adminDashboardUrl;
    const baseUrl = `${adminDashboardUrl}/phrasery/stripe/subscription`;

    if (user.subscription_granted_by_admin && user.granted_subscription) {
      return { redirectUrl: `${baseUrl}/manage-granted` };
    }

    return { redirectUrl: `${baseUrl}/manage` };
  }

  @Get("subscription-management")
  @UseGuards(CanvaJwtGuard)
  async getSubscriptionManagementData(
    @CanvaUserDecorator() canvaUser: CanvaUser,
  ) {
    const user = await this.usersService.findByCanvaUid(canvaUser.userId);

    if (!user) {
      throw new NotFoundException("User not found");
    }
    if (!user.stripe_customer_id) {
      throw new NotFoundException("No subscription found");
    }

    return this.stripeService.getSubscriptionManagementData(
      user.stripe_customer_id,
    );
  }

  @Get("granted-subscription-management")
  @UseGuards(CanvaJwtGuard)
  async getGrantedSubscriptionManagementData(
    @CanvaUserDecorator() canvaUser: CanvaUser,
  ) {
    return this.stripeService.getGrantedSubscriptionData(canvaUser.userId);
  }

  @Post("cancel-granted-subscription")
  @UseGuards(CanvaJwtGuard)
  async cancelGrantedSubscription(@CanvaUserDecorator() canvaUser: CanvaUser) {
    await this.stripeService.cancelGrantedSubscription(canvaUser.userId);
    return { message: "Granted subscription cancelled successfully" };
  }
}
