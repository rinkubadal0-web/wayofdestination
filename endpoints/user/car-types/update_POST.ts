import { schema, OutputType } from "./update_POST.schema";
import { getServerUserSession } from "../../../helpers/getServerUserSession";
import { db } from "../../../helpers/db";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const json = superjson.parse(await request.text());
    const { carTypeIds } = schema.parse(json);

    await db.transaction().execute(async (trx) => {
      // First, remove all existing car types for this user
      await trx
        .deleteFrom("userCarTypes")
        .where("userId", "=", user.id)
        .execute();

      // Then, insert the new selection if any
      if (carTypeIds.length > 0) {
        await trx
          .insertInto("userCarTypes")
          .values(
            carTypeIds.map((carTypeId) => ({
              userId: user.id,
              carTypeId: carTypeId,
            }))
          )
          .execute();
      }
    });

    return new Response(
      superjson.stringify({
        success: true,
        carTypeIds,
      } satisfies OutputType),
      {
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error updating user car types:", error);
    return new Response(
      superjson.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      { status: 500 }
    );
  }
}