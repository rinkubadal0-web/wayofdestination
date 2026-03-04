import { schema, OutputType } from "./get_GET.schema";
import { db } from "../../../helpers/db";
import { getServerUserSession } from "../../../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);

    let prefs = await db
      .selectFrom("driverPreferences")
      .selectAll()
      .where("driverId", "=", user.id)
      .executeTakeFirst();

    if (!prefs) {
      // Create default preferences if not exist
      prefs = await db
        .insertInto("driverPreferences")
        .values({
          driverId: user.id,
          preferredRangeKm: 50, // Default local range
          outstationRangeKm: 500, // Default outstation range
          notifyNewDuties: true,
          preferredCities: [],
          updatedAt: new Date(),
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    }

    return new Response(superjson.stringify(prefs satisfies OutputType));
  } catch (error) {
    console.error("Error fetching driver preferences:", error);
    return new Response(
      superjson.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      { status: 500 }
    );
  }
}