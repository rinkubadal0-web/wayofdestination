import { schema, OutputType } from "./unassign_POST.schema";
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

    // Verify cab ownership
    if (user.role !== "admin") {
      const cab = await db
        .selectFrom("cabs")
        .select("ownerId")
        .where("id", "=", input.cabId)
        .executeTakeFirst();

      if (!cab || cab.ownerId !== user.id) {
        return new Response(
          superjson.stringify({ error: "Unauthorized: You do not own this cab" }),
          { status: 403 }
        );
      }
    }

    // Deactivate assignment
    await db
      .updateTable("driverAssignments")
      .set({ isActive: false })
      .where("cabId", "=", input.cabId)
      .where("driverId", "=", input.driverId)
      .where("isActive", "=", true)
      .execute();

    return new Response(superjson.stringify({ success: true } satisfies OutputType));
  } catch (error) {
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 400 }
    );
  }
}