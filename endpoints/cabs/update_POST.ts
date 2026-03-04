import { schema, OutputType } from "./update_POST.schema";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { db } from "../../helpers/db";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    if (user.role !== "admin" && user.role !== "owner") {
      return new Response(
        superjson.stringify({ error: "Unauthorized" }),
        { status: 403 }
      );
    }

    // Check ownership if not admin
    if (user.role !== "admin") {
      const existingCab = await db
        .selectFrom("cabs")
        .select("ownerId")
        .where("id", "=", input.id)
        .executeTakeFirst();

      if (!existingCab || existingCab.ownerId !== user.id) {
        return new Response(
          superjson.stringify({ error: "Unauthorized: You do not own this cab" }),
          { status: 403 }
        );
      }
    }

    const updatedCab = await db
      .updateTable("cabs")
      .set({
        carTypeId: input.carTypeId,
        registrationNumber: input.registrationNumber,
        modelName: input.modelName,
        color: input.color,
        isActive: input.isActive,
      })
      .where("id", "=", input.id)
      .returningAll()
      .executeTakeFirstOrThrow();

    return new Response(superjson.stringify({ cab: updatedCab } satisfies OutputType));
  } catch (error) {
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 400 }
    );
  }
}