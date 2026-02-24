import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const stripeProductIdPlus = process.env.STRIPE_PRODUCT_ID_PLUS;
  const stripeProductIdPro = process.env.STRIPE_PRODUCT_ID_PRO;
  const stripeProductIdPremium = process.env.STRIPE_PRODUCT_ID_PREMIUM;

  if (!stripeProductIdPlus || !stripeProductIdPro || !stripeProductIdPremium) {
    throw new Error(
      "STRIPE_PRODUCT_ID_PLUS, STRIPE_PRODUCT_ID_PRO, and STRIPE_PRODUCT_ID_PREMIUM environment variables are required"
    );
  }

  // Create basic subscription (free tier with limits)
  const basic = await prisma.subscription.upsert({
    where: { name: "basic" },
    update: {
      phraseLength: 100,
      phraseCount: 10,
    },
    create: {
      name: "basic",
      stripe_product_id: null,
      phraseLength: 150,
      phraseCount: 15,
    },
  });

  console.log("Created basic subscription:", basic);

  // Create plus subscription (unlimited)
  const plus = await prisma.subscription.upsert({
    where: { name: "plus" },
    update: {
      stripe_product_id: stripeProductIdPlus,
      phraseLength: 350,
      phraseCount: null,
    },
    create: {
      name: "plus",
      stripe_product_id: stripeProductIdPlus,
      phraseLength: 350,
      phraseCount: null,
    },
  });

  console.log("Created plus subscription:", plus);

  // Create pro subscription (unlimited)
  const pro = await prisma.subscription.upsert({
    where: { name: "pro" },
    update: {
      stripe_product_id: stripeProductIdPro,
      phraseLength: null,
      phraseCount: null,
    },
    create: {
      name: "pro",
      stripe_product_id: stripeProductIdPro,
      phraseLength: null,
      phraseCount: null,
    },
  });

  console.log("Created pro subscription:", pro);

  // Create premium subscription (unlimited)
  const premium = await prisma.subscription.upsert({
    where: { name: "premium" },
    update: {
      stripe_product_id: stripeProductIdPremium,
      phraseLength: null,
      phraseCount: null,
    },
    create: {
      name: "premium",
      stripe_product_id: stripeProductIdPremium,
      phraseLength: null,
      phraseCount: null,
    },
  });

  console.log("Created premium subscription:", premium);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
