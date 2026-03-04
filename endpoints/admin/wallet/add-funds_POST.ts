import { schema, OutputType } from "./add-funds_POST.schema";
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

    // Use a transaction to ensure atomicity
    const result = await db.transaction().execute(async (trx) => {
      // Verify target user exists
      const targetUser = await trx
        .selectFrom("users")
        .select("id")
        .where("id", "=", userId)
        .executeTakeFirst();

      if (!targetUser) {
        throw new Error(`User with ID ${userId} not found`);
      }

      // 1. Create wallet transaction record
      const transaction = await trx
        .insertInto("walletTransactions")
        .values({
          userId: userId,
          amount: amount.toString(), // Convert to string for Numeric column
          transactionType: "admin_credit",
          description: description || "Funds added by admin",
          createdAt: new Date(),
        })
        .returningAll()
        .executeTakeFirstOrThrow();

      // 2. Update user wallet balance
      const updatedUser = await trx
        .updateTable("users")
        .set({
          walletBalance: sql`wallet_balance + ${amount}`,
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
        console.log(`Syncing add funds to COMMTACT for user ${userId}, phone: ${targetUser.phone}`);
        await walletTransaction({
          phone: targetUser.phone,
          amount: amount,
          description: description || "Funds added by admin via REACH",
          source: "REACH",
        });
        console.log(`Successfully synced add funds to COMMTACT for user ${userId}`);
      } else {
        console.log(`User ${userId} has no phone number, skipping COMMTACT sync`);
      }
    } catch (commtactError) {
      console.warn(
        `Failed to sync add funds to COMMTACT for user ${userId}:`,
        commtactError instanceof Error ? commtactError.message : commtactError
      );
    }

    return new Response(superjson.stringify(result satisfies OutputType));
  } catch (error) {
    return new Response(
      superjson.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      { status: 400 }
    );
  }
}