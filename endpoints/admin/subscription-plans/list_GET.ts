import { schema, OutputType } from "./list_GET.schema";
import { db } from "../../../helpers/db";
import { getServerUserSession } from "../../../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);

    if (user.role !== "admin") {
      return new Response(
        superjson.stringify({ error: "Unauthorized: Admin access required" }),
        { status: 403 }
      );
    }

    const plans = await db
      .selectFrom("subscriptionPlans")
      .selectAll()
      .orderBy("price", "asc")
      .execute();

    // Map numeric strings back to numbers if needed, though Kysely's numeric type usually returns strings for precision.
    // The schema expects numbers for price in OutputType, so we parse it.
    const mappedPlans = plans.map((p) => ({
      ...p,
      price: parseFloat(p.price as string),
    }));

    return new Response(superjson.stringify(mappedPlans satisfies OutputType));
  } catch (error) {
    console.error("Error fetching subscription plans:", error);
    return new Response(
      superjson.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      { status: 500 }
    );
  }
}