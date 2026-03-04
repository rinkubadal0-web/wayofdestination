import { schema, OutputType } from "./deduct-funds_POST.schema";
import { getServerUserSession } from "../../../helpers/getServerUserSession";
import { db } from "../../../helpers/db";
import { sql } from "kysely";
import superjson from "superjson";
import { walletTransaction } from "../../../helpers/commtactApi";

export async function handle(request: Request) {
  try {
    const { user: adminUser } = await getServerUserSession(request);

    if (adminUser.role !== "admin") {
      return new Response(
        superjson.stringify({ error: "Unauthorized: Admin access required" }),
        { status: 403 }
      );
    }

    const json = superjson.parse(await request.text());
    const { userId, amount, description } = schema.parse(json);

    // Use a transaction to ensure atomicity and consistency
    const result = await db.transaction().execute(async (trx) => {
      // 1. Verify target user exists and check balance
      const targetUser = await trx
        .selectFrom("users")
        .select(["id", "walletBalance"])
        .where("id", "=", userId)
        .executeTakeFirst();

      if (!targetUser) {
        throw new Error(`User with ID ${userId} not found`);
      }

      const currentBalance = parseFloat(targetUser.walletBalance?.toString() || "0");
      if (currentBalance < amount) {
        throw new Error(`Insufficient balance. Current balance: ${currentBalance}, Attempted deduction: ${amount}`);
      }

      // 2. Create wallet transaction record
      const transaction = await trx
        .insertInto("walletTransactions")
        .values({
          userId: userId,
          amount: amount.toString(), // Store the absolute amount deducted
          transactionType: "admin_debit",
          description: description || "Funds deducted by admin",
          createdAt: new Date(),
        })
        .returningAll()
        .executeTakeFirstOrThrow();

      // 3. Update user wallet balance
      const updatedUser = await trx
        .updateTable("users")
        .set({
          walletBalance: sql`wallet_balance - ${amount}`,
        })
        .where("id", "=", userId)
        .returning("walletBalance")
        .executeTakeFirstOrThrow();

      return {
        success: true,
        transaction,
        newBalance: parseFloat(updatedUser.walletBalance?.toString() || "0"),
      };
    });

    // Sync with COMMTACT wallet if user has phone number
    try {
      const targetUser = await db
        .selectFrom("users")
        .select("phone")
        .where("id", "=", userId)
        .executeTakeFirst();

      if (targetUser?.phone) {
        console.log(`Syncing deduct funds to COMMTACT for user ${userId}, phone: ${targetUser.phone}`);
        await walletTransaction({
          phone: targetUser.phone,
          amount: -amount, // Negative amount for deduction
          description: description || "Funds deducted by admin via REACH",
          source: "REACH",
        });
        console.log(`Successfully synced deduct funds to COMMTACT for user ${userId}`);
      } else {
        console.log(`User ${userId} has no phone number, skipping COMMTACT sync`);
      }
    } catch (commtactError) {
      console.warn(
        `Failed to sync deduct funds to COMMTACT for user ${userId}:`,
        commtactError instanceof Error ? commtactError.message : commtactError
      );
    }

    return new Response(superjson.stringify(result satisfies OutputType));
  } catch (error) {
    console.error("Error deducting funds:", error);
    return new Response(
      superjson.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      { status: 400 }
    );
  }
}