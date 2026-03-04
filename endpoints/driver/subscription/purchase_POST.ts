import { schema, OutputType } from "./purchase_POST.schema";
import { db } from "../../../helpers/db";
import { getServerUserSession } from "../../../helpers/getServerUserSession";
import superjson from "superjson";
import { Selectable } from "kysely";
import { DriverSubscriptions } from "../../../helpers/schema";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);

    if (user.role !== "driver" && user.role !== "owner") {
      return new Response(
        superjson.stringify({
          error: "Unauthorized: Only drivers/owners can purchase subscriptions",
        }),
        { status: 403 }
      );
    }

    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    // Run within transaction to ensure atomicity of wallet deduction and subscription creation
    const newSubscription = await db.transaction().execute(async (trx) => {
      // 1. Fetch Plan
      const plan = await trx
        .selectFrom("subscriptionPlans")
        .select(["id", "price", "durationHours", "isActive"])
        .where("id", "=", input.planId)
        .executeTakeFirst();

      if (!plan || !plan.isActive) {
        throw new Error("Invalid or inactive subscription plan");
      }

      const price = parseFloat(plan.price as string);

      // 2. Check Wallet Balance
      const currentUser = await trx
        .selectFrom("users")
        .select("walletBalance")
        .where("id", "=", user.id)
        .executeTakeFirstOrThrow();

      const currentBalance = parseFloat(currentUser.walletBalance as string);

      if (currentBalance < price) {
        throw new Error(
          `Insufficient funds. Required: ${price}, Available: ${currentBalance}`
        );
      }

      // 3. Deduct from Wallet
      await trx
        .updateTable("users")
        .set({
          walletBalance: (currentBalance - price).toString(),
        })
        .where("id", "=", user.id)
        .execute();

      // 4. Record Transaction
      await trx
        .insertInto("walletTransactions")
        .values({
          userId: user.id,
          amount: (-price).toString(),
          transactionType: "debit",
          description: `Subscription purchase: Plan #${plan.id}`,
        })
        .execute();

      // 5. Create Subscription Record
      // Determine expiration
      const now = new Date();
      const expiresAt = new Date(now.getTime() + plan.durationHours * 60 * 60 * 1000);

      // Invalidate any existing active subscriptions?
      // Usually, you might extend the existing one or just add a new one.
      // For simplicity, we just add a new record. The logic for "active" will check for any valid record.
      // But we should probably mark old ones as inactive if they overlap, or just let them run out.
      // Let's just set previous active ones to inactive to keep it clean if we only allow one at a time.
      await trx
        .updateTable("driverSubscriptions")
        .set({ isActive: false })
        .where("driverId", "=", user.id)
        .where("isActive", "=", true)
        .execute();

      const sub = await trx
        .insertInto("driverSubscriptions")
        .values({
          driverId: user.id,
          planId: plan.id,
          purchasedAt: now,
          expiresAt: expiresAt,
          isActive: true,
        })
        .returningAll()
        .executeTakeFirstOrThrow();

      return sub;
    });

    return new Response(
      superjson.stringify(newSubscription satisfies OutputType)
    );
  } catch (error) {
    console.error("Error purchasing subscription:", error);
    return new Response(
      superjson.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      { status: 400 } // 400 for logic errors like insufficient funds
    );
  }
}