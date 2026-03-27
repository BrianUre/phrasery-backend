-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "canva_uid" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "stripe_customer_id" TEXT,
    "datev_number" INTEGER,
    "subscription_tier_id" TEXT NOT NULL,
    "is_banned" BOOLEAN NOT NULL DEFAULT false,
    "is_disconnected" BOOLEAN NOT NULL DEFAULT false,
    "subscription_granted_by_admin" BOOLEAN NOT NULL DEFAULT false,
    "granted_subscription_id" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subscription" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "stripe_product_id" TEXT,
    "phraseLength" INTEGER,
    "phraseCount" INTEGER,

    CONSTRAINT "Subscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Text" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Text_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_canva_uid_key" ON "User"("canva_uid");

-- CreateIndex
CREATE UNIQUE INDEX "User_stripe_customer_id_key" ON "User"("stripe_customer_id");

-- CreateIndex
CREATE UNIQUE INDEX "User_datev_number_key" ON "User"("datev_number");

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_name_key" ON "Subscription"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_stripe_product_id_key" ON "Subscription"("stripe_product_id");

-- CreateIndex
CREATE INDEX "Text_userId_idx" ON "Text"("userId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_subscription_tier_id_fkey" FOREIGN KEY ("subscription_tier_id") REFERENCES "Subscription"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_granted_subscription_id_fkey" FOREIGN KEY ("granted_subscription_id") REFERENCES "Subscription"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Text" ADD CONSTRAINT "Text_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
