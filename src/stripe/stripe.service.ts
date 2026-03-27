import { Injectable, NotFoundException } from "@nestjs/common";
import Stripe from "stripe";
import { ConfigService } from "../config/config.service";
import { PrismaService } from "../db/prisma.service";
import { UsersService } from "../user/users.service";
import { SubscriptionsService } from "../subscription/subscriptions.service";

@Injectable()
export class StripeService {
  private readonly stripe: Stripe;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly subscriptionsService: SubscriptionsService,
  ) {
    this.stripe = new Stripe(this.configService.stripeSecretKey, {
      apiVersion: "2023-10-16",
    });
  }

  async createOrGetCustomer(
    email: string | null | undefined,
    name: string | null | undefined,
    canvaUid: string,
  ): Promise<Stripe.Customer> {
    const user = await this.usersService.findByCanvaUid(canvaUid);

    if (user?.stripe_customer_id) {
      const customer = await this.stripe.customers.retrieve(
        user.stripe_customer_id,
      );
      if (!customer.deleted) {
        return customer;
      }
    }

    const datevNumber =
      await this.usersService.generateDatevNumberForUser(canvaUid);

    const customer = await this.stripe.customers.create({
      email: email || undefined,
      name: name || undefined,
      metadata: {
        canva_uid: canvaUid,
      },
      invoice_settings: {
        custom_fields: [
          { name: "Customer number", value: String(datevNumber) },
        ],
      },
    });

    if (user) {
      await this.usersService.updateByCanvaUid(canvaUid, {
        stripe_customer_id: customer.id,
      });
    }

    return customer;
  }

  async updateCustomer(
    customerId: string,
    data: {
      email?: string;
      name?: string;
    },
  ): Promise<Stripe.Customer> {
    return this.stripe.customers.update(customerId, data);
  }

  async getCheckoutSession(
    sessionId: string,
  ): Promise<Stripe.Checkout.Session> {
    return this.stripe.checkout.sessions.retrieve(sessionId);
  }

  async createCheckoutSession(
    customerId: string,
    subscriptionId: string,
    userId: string,
  ): Promise<Stripe.Checkout.Session> {
    const subscription =
      await this.subscriptionsService.findOne(subscriptionId);
    if (!subscription) {
      throw new NotFoundException(
        `Subscription with ID ${subscriptionId} not found`,
      );
    }

    if (!subscription.stripe_product_id) {
      throw new Error("Subscription does not have a Stripe product ID");
    }

    const prices = await this.stripe.prices.list({
      product: subscription.stripe_product_id,
      active: true,
      type: "recurring",
      limit: 1,
    });

    if (prices.data.length === 0) {
      throw new Error(
        `No active price found for product ${subscription.stripe_product_id}`,
      );
    }

    const priceId = prices.data[0].id;
    const adminDashboardUrl = this.configService.adminDashboardUrl;

    const session = await this.stripe.checkout.sessions.create({
      allow_promotion_codes: true,
      customer: customerId,
      payment_method_types: ["card", "paypal"],
      mode: "subscription",
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: `${adminDashboardUrl}/phrasery/stripe/subscription/confirmation?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${adminDashboardUrl}/phrasery/stripe/subscription/cancellation`,
      metadata: {
        userId,
        subscriptionId,
      },
      billing_address_collection: "required",
      tax_id_collection: {
        enabled: true,
      },
      automatic_tax: {
        enabled: true,
      },
      customer_update: {
        name: "auto",
        address: "auto",
      },
    });

    return session;
  }

  async getSubscriptionManagementData(customerId: string): Promise<{
    product_name: string | null;
    customer_email: string | null;
    current_period_end: number | null;
    cancel_at_period_end: boolean;
  }> {
    const subscriptions = await this.stripe.subscriptions.list({
      customer: customerId,
      status: "active",
      limit: 1,
    });

    if (subscriptions.data.length === 0) {
      throw new NotFoundException("No active subscription found");
    }

    const subscription = subscriptions.data[0];
    const customer = (await this.stripe.customers.retrieve(
      customerId,
    )) as Stripe.Customer;

    let product_name: string | null = null;
    const productId =
      typeof subscription.items.data[0]?.price.product === "string"
        ? subscription.items.data[0].price.product
        : subscription.items.data[0]?.price.product?.id;
    if (productId) {
      const dbSubscription =
        await this.subscriptionsService.findByStripeProductId(productId);
      if (dbSubscription?.name) {
        product_name =
          dbSubscription.name.charAt(0).toUpperCase() +
          dbSubscription.name.slice(1).toLowerCase();
      }
    }

    return {
      product_name,
      customer_email: customer.email ?? null,
      current_period_end: subscription.current_period_end,
      cancel_at_period_end: subscription.cancel_at_period_end ?? false,
    };
  }

  async cancelSubscription(customerId: string): Promise<Stripe.Subscription> {
    const subscriptions = await this.stripe.subscriptions.list({
      customer: customerId,
      status: "active",
      limit: 1,
    });

    if (subscriptions.data.length === 0) {
      throw new NotFoundException("No active subscription found");
    }

    return this.stripe.subscriptions.update(subscriptions.data[0].id, {
      cancel_at_period_end: true,
    });
  }

  async restoreSubscription(customerId: string): Promise<Stripe.Subscription> {
    const subscriptions = await this.stripe.subscriptions.list({
      customer: customerId,
      status: "active",
      limit: 1,
    });

    if (subscriptions.data.length === 0) {
      throw new NotFoundException("No active subscription found");
    }

    const subscription = subscriptions.data[0];
    if (!subscription.cancel_at_period_end) {
      throw new Error("Subscription is not scheduled for cancellation");
    }

    return this.stripe.subscriptions.update(subscription.id, {
      cancel_at_period_end: false,
    });
  }

  async cancelSubscriptionImmediately(
    customerId: string,
  ): Promise<Stripe.Subscription> {
    const subscriptions = await this.stripe.subscriptions.list({
      customer: customerId,
      status: "active",
      limit: 1,
    });

    if (subscriptions.data.length === 0) {
      throw new NotFoundException("No active subscription found");
    }

    return this.stripe.subscriptions.cancel(subscriptions.data[0].id);
  }

  async getGrantedSubscriptionData(userId: string): Promise<{
    product_name: string | null;
    customer_email: string | null;
  }> {
    const user =
      await this.usersService.findByCanvaUidWithSubscriptions(userId);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    if (!user.subscription_granted_by_admin || !user.granted_subscription) {
      throw new NotFoundException("No granted subscription found");
    }

    const name = user.granted_subscription.name;
    const product_name = name
      ? name.charAt(0).toUpperCase() + name.slice(1).toLowerCase()
      : null;

    return {
      product_name,
      customer_email: user.email ?? null,
    };
  }

  async cancelGrantedSubscription(userId: string): Promise<void> {
    const user =
      await this.usersService.findByCanvaUidWithSubscriptions(userId);
    if (!user) {
      throw new NotFoundException("User not found");
    }
    if (!user.subscription_granted_by_admin || !user.granted_subscription) {
      throw new NotFoundException("No granted subscription found");
    }
    await this.usersService.revokeGrantedSubscription(userId);
  }

  async handleWebhookEvent(event: Stripe.Event): Promise<void> {
    switch (event.type) {
      case "customer.updated": {
        const customer = event.data.object as Stripe.Customer;
        await this.handleCustomerUpdated(customer);
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        await this.handleSubscriptionCreatedOrUpdated(subscription);
        break;
      }
      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        await this.handleSubscriptionDeleted(subscription);
        break;
      }
      default:
        break;
    }
  }

  private async handleCustomerUpdated(
    customer: Stripe.Customer,
  ): Promise<void> {
    if (!customer.metadata?.canva_uid) {
      return;
    }

    const user = await this.usersService.findByCanvaUid(
      customer.metadata.canva_uid,
    );
    if (!user) {
      return;
    }

    await this.usersService.updateByCanvaUid(customer.metadata.canva_uid, {
      email: customer.email || undefined,
      name: customer.name || undefined,
    });
  }

  private async handleSubscriptionCreatedOrUpdated(
    subscription: Stripe.Subscription,
  ): Promise<void> {
    const customerId = subscription.customer as string;
    const user = await this.prisma.user.findUnique({
      where: { stripe_customer_id: customerId },
    });

    if (!user) {
      return;
    }

    const priceId = subscription.items.data[0]?.price.id;
    if (!priceId) {
      return;
    }

    const price = await this.stripe.prices.retrieve(priceId);
    const productId = price.product as string;

    const dbSubscription =
      await this.subscriptionsService.findByStripeProductId(productId);

    if (dbSubscription) {
      await this.usersService.updateByCanvaUid(user.canva_uid, {
        subscription_tier: {
          connect: { id: dbSubscription.id },
        },
      });
    }
  }

  private async handleSubscriptionDeleted(
    subscription: Stripe.Subscription,
  ): Promise<void> {
    const customerId = subscription.customer as string;
    const user = await this.prisma.user.findUnique({
      where: { stripe_customer_id: customerId },
    });

    if (!user) {
      return;
    }

    const basicSubscription =
      await this.subscriptionsService.findByName("basic");
    if (!basicSubscription) {
      throw new Error(
        'Default subscription "basic" not found. Ensure subscriptions are seeded.',
      );
    }
    await this.usersService.updateByCanvaUid(user.canva_uid, {
      subscription_tier: {
        connect: { id: basicSubscription.id },
      },
    });

    // If user disconnected from Canva, delete them now that subscription ended
    if (user.is_disconnected) {
      await this.usersService.deleteByCanvaUid(user.canva_uid);
    }
  }
}
