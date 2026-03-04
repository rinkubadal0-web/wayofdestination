import { schema, OutputType } from "./transactions_GET.schema";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { db } from "../../helpers/db";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    
    // Parse query params
    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get("page") || "1");
    const limit = parseInt(url.searchParams.get("limit") || "20");
    
    const validatedInput = schema.parse({ page, limit });
    const offset = (validatedInput.page - 1) * validatedInput.limit;

    const transactions = await db
      .selectFrom("walletTransactions")
      .selectAll()
      .where("userId", "=", user.id)
      .orderBy("createdAt", "desc")
      .limit(validatedInput.limit)
      .offset(offset)
      .execute();

    const totalResult = await db
      .selectFrom("walletTransactions")
      .where("userId", "=", user.id)
      .select(db.fn.count("id").as("count"))
      .executeTakeFirst();

    const total = Number(totalResult?.count || 0);
    const totalPages = Math.ceil(total / validatedInput.limit);

    return new Response(
      superjson.stringify({
        transactions,
        total,
        page: validatedInput.page,
        totalPages,
      } satisfies OutputType)
    );
  } catch (error) {
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 400 }
    );
  }
}