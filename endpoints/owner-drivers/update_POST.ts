import { schema, OutputType } from "./update_POST.schema";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { db } from "../../helpers/db";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    if (user.role !== "owner") {
      return new Response(
        superjson.stringify({ error: "Unauthorized: Only owners can update drivers" }),
        { status: 403 }
      );
    }

    // Verify ownership
    const existingDriver = await db
      .selectFrom("ownerDrivers")
      .select("ownerId")
      .where("id", "=", input.id)
      .executeTakeFirst();

    if (!existingDriver || existingDriver.ownerId !== user.id) {
      return new Response(
        superjson.stringify({ error: "Unauthorized: You do not own this driver record" }),
        { status: 403 }
      );
    }

    const driver = await db
      .updateTable("ownerDrivers")
      .set({
        driverName: input.driverName,
        driverPhone: input.driverPhone ?? null,
        driverPhotoUrl: input.driverPhotoUrl ?? null,
        licenseNumber: input.licenseNumber ?? null,
        isActive: input.isActive,
      })
      .where("id", "=", input.id)
      .returningAll()
      .executeTakeFirstOrThrow();

    return new Response(superjson.stringify({ driver } satisfies OutputType));
  } catch (error) {
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 400 }
    );
  }
}