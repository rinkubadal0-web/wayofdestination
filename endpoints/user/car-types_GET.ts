import { schema, OutputType } from "./car-types_GET.schema";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { db } from "../../helpers/db";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);

    const userCarTypes = await db
      .selectFrom("userCarTypes")
      .select("carTypeId")
      .where("userId", "=", user.id)
      .execute();

    const carTypeIds = userCarTypes.map((uct) => uct.carTypeId);

    return new Response(
      superjson.stringify({ carTypeIds } satisfies OutputType),
      {
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error fetching user car types:", error);
    return new Response(
      superjson.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      { status: 500 }
    );
  }
}