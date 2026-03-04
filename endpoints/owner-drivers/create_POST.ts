import { schema, OutputType } from "./create_POST.schema";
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
        superjson.stringify({ error: "Unauthorized: Only owners can create drivers" }),
        { status: 403 }
      );
    }

    const driver = await db
      .insertInto("ownerDrivers")
      .values({
        ownerId: user.id,
        driverName: input.driverName,
        driverPhone: input.driverPhone ?? null,
        driverPhotoUrl: input.driverPhotoUrl ?? null,
        licenseNumber: input.licenseNumber ?? null,
        isActive: true,
        createdAt: new Date(),
      })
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