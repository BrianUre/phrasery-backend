/**
 * Database types inferred from Prisma.
 * This module serves as the single source of truth for database types,
 * keeping Prisma as a third-party dependency isolated to the db module.
 */

import {
  User as PrismaUser,
  Subscription as PrismaSubscription,
  Text as PrismaText,
  Prisma,
} from "@prisma/client";

export type User = PrismaUser;
export type Subscription = PrismaSubscription;
export type Text = PrismaText;

export type UserCreateInput = Prisma.UserCreateInput;
export type UserUpdateInput = Prisma.UserUpdateInput;
export type TextCreateInput = Prisma.TextCreateInput;
export type TextUpdateInput = Prisma.TextUpdateInput;

export type UserWithSubscriptions = PrismaUser & {
  subscription_tier: PrismaSubscription | null;
  granted_subscription: PrismaSubscription | null;
};
