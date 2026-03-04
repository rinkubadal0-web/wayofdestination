import { schema, OutputType } from "./update-assignment_POST.schema";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { db } from "../../helpers/db";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    // Fetch duty to verify ownership and status
    const duty = await db
      .selectFrom("duties")
      .select(["posterId", "status"])
      .where("id", "=", input.dutyId)
      .executeTakeFirst();

    if (!duty) {
      return new Response(
        superjson.stringify({ error: "Duty not found" }),
        { status: 404 }
      );
    }

    // Any user who posted the duty can update assignments (not restricted to owners)
    if (duty.posterId !== user.id) {
      return new Response(
        superjson.stringify({ error: "Unauthorized: You can only update assignments for your own duties" }),
        { status: 403 }
      );
    }

    if (duty.status !== "accepted") {
      return new Response(
        superjson.stringify({ error: "Duty must be in 'accepted' status to update assignment" }),
        { status: 400 }
      );
    }

    // Verify cab ownership only for owners — drivers don't have cabs in the cabs table
    if (input.assignedCabId != null && user.role === "owner") {
      const cab = await db
        .selectFrom("cabs")
        .select("ownerId")
        .where("id", "=", input.assignedCabId)
        .executeTakeFirst();

      if (!cab || cab.ownerId !== user.id) {
        return new Response(
          superjson.stringify({ error: "Unauthorized: You do not own this cab" }),
          { status: 403 }
        );
      }
    }

    // Verify owner driver belongs to the current user if provided
    if (input.assignedOwnerDriverId != null) {
      const ownerDriver = await db
        .selectFrom("ownerDrivers")
        .select("ownerId")
        .where("id", "=", input.assignedOwnerDriverId)
        .executeTakeFirst();

      if (!ownerDriver || ownerDriver.ownerId !== user.id) {
        return new Response(
          superjson.stringify({ error: "Unauthorized: This owner driver does not belong to you" }),
          { status: 403 }
        );
      }
    }

    // Mutually exclusive driver assignment:
    // - If assignedOwnerDriverId is provided, clear assignedDriverId
    // - If assignedDriverId is provided, clear assignedOwnerDriverId
    let resolvedDriverId: number | null | undefined = input.assignedDriverId;
    let resolvedOwnerDriverId: number | null | undefined = input.assignedOwnerDriverId;

    if (input.assignedOwnerDriverId != null) {
      resolvedDriverId = null;
    } else if (input.assignedDriverId != null) {
      resolvedOwnerDriverId = null;
    }

    await db
      .updateTable("duties")
      .set({
        assignedCabId: input.assignedCabId ?? null,
        assignedDriverId: resolvedDriverId ?? null,
        assignedOwnerDriverId: resolvedOwnerDriverId ?? null,
      })
      .where("id", "=", input.dutyId)
      .execute();

    const updatedDuty = await db
      .selectFrom("duties")
      .selectAll()
      .where("id", "=", input.dutyId)
      .executeTakeFirstOrThrow();

    console.log(`[update-assignment] Duty ${input.dutyId} assignment updated by user ${user.id}`);

    return new Response(superjson.stringify({ duty: updatedDuty } satisfies OutputType));
  } catch (error) {
    console.error("[update-assignment] Error:", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 400 }
    );
  }
}