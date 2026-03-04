import { schema, OutputType } from "./update_POST.schema";
import superjson from 'superjson';
import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    // Verify duty existence and driver assignment
    const duty = await db
      .selectFrom('duties')
      .select(['assignedDriverId', 'assignedOwnerDriverId', 'status'])
      .where('id', '=', input.dutyId)
      .executeTakeFirst();

    if (!duty) {
      throw new Error("Duty not found");
    }

    // Check if the user is the assigned driver
    const isAssignedDriver = duty.assignedDriverId === user.id;
    // Note: assignedOwnerDriverId usually points to an 'ownerDrivers' record, not the 'users' table directly in this schema context usually,
    // but the prompt implies verifying if the user is authorized.
    // If the user is an owner-driver, they might be logged in as a user.
    // For simplicity and security, we strictly check if the logged-in user's ID matches the assigned driver ID.
    // If the system allows owners to drive, there might be a linkage, but usually the 'driver' role user is what we care about here.
    // We will stick to checking assignedDriverId for now as per standard flow.
    // However, the prompt mentions "assignedOwnerDriverId (if applicable)".
    // If assignedOwnerDriverId is set, it means an owner driver is doing the job.
    // We need to check if the current user owns that ownerDriver record.
    
    let isAuthorized = isAssignedDriver;

    if (!isAuthorized && duty.assignedOwnerDriverId) {
        const ownerDriver = await db
            .selectFrom('ownerDrivers')
            .select('ownerId')
            .where('id', '=', duty.assignedOwnerDriverId)
            .executeTakeFirst();
        
        if (ownerDriver && ownerDriver.ownerId === user.id) {
            isAuthorized = true;
        }
    }

    if (!isAuthorized) {
      // Allow admins to update location? Probably not for GPS tracking.
      // But let's stick to driver/owner logic.
       throw new Error("Not authorized to update location for this duty");
    }

    // Only allow updates for ongoing duties
    if (duty.status !== 'accepted') {
        // We might want to allow 'active' or 'in_progress' if those statuses existed, 
        // but based on schema DutyStatus = "accepted" | "cancelled" | "completed" | "open"
        // "accepted" is the closest to "in progress".
        throw new Error("Duty is not in progress");
    }

    const now = new Date();

    // Upsert location
    // We use ON CONFLICT (duty_id) DO UPDATE ...
    // Note: The schema for driverLocations has a unique constraint on dutyId usually for 1-to-1 mapping active location.
    // Let's verify schema: driverLocations has 'id', 'dutyId', 'driverId'. 
    // If there is no unique constraint on dutyId in the DB, we might insert multiple rows.
    // Kysely's onConflict requires a constraint name or column(s) that have a unique index.
    // Assuming dutyId has a unique index for the purpose of "current location". 
    // If not, we should probably update the latest or just insert. 
    // Given the requirement "store only the latest location", upsert is best.
    // If the DB doesn't have a unique constraint, onConflict might fail or do nothing depending on driver.
    // We will assume `driver_locations_duty_id_key` or similar exists, or simply try to update first, if not found then insert.
    // But standard `insert ... on conflict` is preferred.
    
    // safe approach without knowing exact index name:
    // Try to check if record exists
    const existingLocation = await db
        .selectFrom('driverLocations')
        .select('id')
        .where('dutyId', '=', input.dutyId)
        .executeTakeFirst();

    if (existingLocation) {
        await db.updateTable('driverLocations')
            .set({
                latitude: input.latitude,
                longitude: input.longitude,
                heading: input.heading ?? null,
                speed: input.speed ?? null,
                updatedAt: now,
                driverId: user.id // update driver id just in case
            })
            .where('id', '=', existingLocation.id)
            .execute();
    } else {
        await db.insertInto('driverLocations')
            .values({
                dutyId: input.dutyId,
                driverId: user.id,
                latitude: input.latitude,
                longitude: input.longitude,
                heading: input.heading ?? null,
                speed: input.speed ?? null,
                updatedAt: now
            })
            .execute();
    }

    return new Response(superjson.stringify({ success: true, updatedAt: now } satisfies OutputType));
  } catch (error) {
    console.error("Error updating driver location:", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), 
      { status: 400 }
    );
  }
}