import { schema, OutputType } from "./update_POST.schema";
import { db } from "../../../helpers/db";
import { getServerUserSession } from "../../../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);

    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    const existing = await db
      .selectFrom("driverPreferences")
      .select("id")
      .where("driverId", "=", user.id)
      .executeTakeFirst();

    let result;
    if (existing) {
      const updateSet: Record<string, unknown> = { updatedAt: new Date() };

      if (input.preferredRangeKm !== undefined) {
        updateSet.preferredRangeKm = input.preferredRangeKm;
      }
      if (input.outstationRangeKm !== undefined) {
        updateSet.outstationRangeKm = input.outstationRangeKm;
      }
      if (input.notifyNewDuties !== undefined) {
        updateSet.notifyNewDuties = input.notifyNewDuties;
      }
      if (input.preferredCities !== undefined) {
        updateSet.preferredCities = input.preferredCities;
      }

      result = await db
        .updateTable("driverPreferences")
        .set(updateSet)
        .where("id", "=", existing.id)
        .returningAll()
        .executeTakeFirstOrThrow();
    } else {
      result = await db
        .insertInto("driverPreferences")
        .values({
          driverId: user.id,
          preferredRangeKm: input.preferredRangeKm ?? 50,
          outstationRangeKm: input.outstationRangeKm ?? 500,
          notifyNewDuties: input.notifyNewDuties ?? true,
          preferredCities: input.preferredCities ?? [],
          updatedAt: new Date(),
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    }

    return new Response(superjson.stringify(result satisfies OutputType));
  } catch (error) {
    console.error("Error updating driver preferences:", error);
    return new Response(
      superjson.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      { status: 500 }
    );
  }
}