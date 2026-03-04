import { schema, OutputType } from "./get_GET.schema";
import superjson from 'superjson';
import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const url = new URL(request.url);
    const dutyIdParam = url.searchParams.get('dutyId');
    
    if (!dutyIdParam) {
      throw new Error("Duty ID is required");
    }

    const dutyId = Number(dutyIdParam);

    // Verify user involvement (Passenger, Driver, or Admin)
    const duty = await db
      .selectFrom('duties')
      .select(['posterId', 'assignedDriverId', 'assignedOwnerDriverId'])
      .where('id', '=', dutyId)
      .executeTakeFirst();

    if (!duty) {
      return new Response(superjson.stringify(null), { status: 404 });
    }

    let isAuthorized = false;
    if (user.role === 'admin') isAuthorized = true;
    if (duty.posterId === user.id) isAuthorized = true;
    if (duty.assignedDriverId === user.id) isAuthorized = true;
    
    // Check owner driver authorization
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
        throw new Error("Not authorized to view location for this duty");
    }

    const location = await db
      .selectFrom('driverLocations')
      .select(['latitude', 'longitude', 'heading', 'speed', 'updatedAt'])
      .where('dutyId', '=', dutyId)
      .orderBy('updatedAt', 'desc') // Get latest just in case multiple exist
      .executeTakeFirst();

    if (!location) {
        // Valid request but no location data yet
        return new Response(superjson.stringify(null));
    }

    return new Response(superjson.stringify(location satisfies OutputType));

  } catch (error) {
    console.error("Error fetching driver location:", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), 
      { status: 500 } // using 500 for auth failure in GET to differ from 404
    );
  }
}