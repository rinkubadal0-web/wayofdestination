import { schema, OutputType } from "./balance_GET.schema";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    
    // walletBalance is Numeric (string) in DB, convert to number for API response as requested
    const balance = parseFloat(user.walletBalance || "0");

    return new Response(
      superjson.stringify({
        balance,
        userId: user.id,
      } satisfies OutputType)
    );
  } catch (error) {
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 400 }
    );
  }
}