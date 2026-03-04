import { schema, OutputType } from "./assign_POST.schema";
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

    // Verify driver exists and is approved
    const driver = await db
      .selectFrom("users")
      .select(["id", "role", "approvalStatus"])
      .where("id", "=", input.driverId)
      .executeTakeFirst();

    if (!driver || driver.role !== "driver" || driver.approvalStatus !== "approved") {
      return new Response(
        superjson.stringify({ error: "Invalid driver selected" }),
        { status: 400 }
      );
    }

    // Transaction to deactivate old assignments and create new one
    const assignment = await db.transaction().execute(async (trx) => {
      // Deactivate any existing active assignment for this cab
      await trx
        .updateTable("driverAssignments")
        .set({ isActive: false })
        .where("cabId", "=", input.cabId)
        .where("isActive", "=", true)
        .execute();

      // Create new assignment
      return await trx
        .insertInto("driverAssignments")
        .values({
          cabId: input.cabId,
          driverId: input.driverId,
          assignedBy: user.id,
          assignedAt: new Date(),
          isActive: true,
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    });

    return new Response(superjson.stringify({ assignment } satisfies OutputType));
  } catch (error) {
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 400 }
    );
  }
}