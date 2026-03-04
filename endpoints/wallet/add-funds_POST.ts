import { schema, OutputType } from "./add-funds_POST.schema";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { db } from "../../helpers/db";
import { sql } from "kysely";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const json = superjson.parse(await request.text());
    const { amount } = schema.parse(json);

    // Use a transaction to ensure atomicity of balance update and transaction record creation
    const result = await db.transaction().execute(async (trx) => {
      // 1. Create wallet transaction record
      const transaction = await trx
        .insertInto("walletTransactions")
        .values({
          userId: user.id,
          amount: amount.toString(), // Convert to string for Numeric column
          transactionType: "credit",
          description: "Funds added via API",
          createdAt: new Date(),
        })
        .returningAll()
        .executeTakeFirstOrThrow();

      // 2. Update user wallet balance
      // We use sql to perform atomic increment: wallet_balance = wallet_balance + amount
      const updatedUser = await trx
        .updateTable("users")
        .set({
          walletBalance: sql`wallet_balance + ${amount}`,
        })
        .where("id", "=", user.id)
        .returning("walletBalance")
        .executeTakeFirstOrThrow();

      return {
        transaction,
        newBalance: parseFloat(updatedUser.walletBalance?.toString() || "0"),
      };
    });

    return new Response(superjson.stringify(result satisfies OutputType));
  } catch (error) {
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 400 }
    );
  }
}