import { schema, OutputType } from "./create_POST.schema";
import superjson from 'superjson';
import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { setServerSession } from "../../helpers/getSetServerSession";
import { getUserStatus } from "../../helpers/commtactApi";

export async function handle(request: Request) {
  try {
    // Require authentication
    const { user, session } = await getServerUserSession(request);

    // Check if user is blocked in COMMTACT
    if (user.phone) {
      try {
        const status = await getUserStatus(user.phone);
        if (status.isBlocked) {
          return new Response(
            superjson.stringify({ error: "Your account has been blocked. Contact support." }), 
            { status: 403 }
          );
        }
      } catch (error) {
        console.warn("Failed to check COMMTACT user status, allowing duty creation to proceed:", error);
      }
    }

    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    // Calculate commission
    const commission = Number(input.totalAmount) - Number(input.driverEarn);

    // Use transaction to ensure atomicity
    const result = await db.transaction().execute(async (trx) => {
      // Insert duty with posterId and posterName from logged-in user
      const duty = await trx
        .insertInto('duties')
        .values({
          carTypeId: input.carTypeId,
          rideType: input.rideType,
          dutyDate: input.dutyDate,
          dutyTime: input.dutyTime,
          pickCity: input.pickCity,
          pickAddress: input.pickAddress,
          pickLat: input.pickLat || null,
          pickLng: input.pickLng || null,
          dropCity: input.dropCity,
          dropAddress: input.dropAddress,
          dropLat: input.dropLat || null,
          dropLng: input.dropLng || null,
          destinationCity: input.destinationCity || null,
          destinationAddress: input.destinationAddress || null,
          totalAmount: input.totalAmount.toString(),
          driverEarn: input.driverEarn.toString(),
          commission: commission.toString(),
          estimatedDistance: input.estimatedDistance?.toString() || null,
          totalSeats: input.totalSeats || 4,
          posterId: user.id,
          posterName: user.displayName,
          status: 'open'
        })
        .returningAll()
        .executeTakeFirstOrThrow();

      // Insert stops if provided
      if (input.stops && input.stops.length > 0) {
        await trx
          .insertInto('dutyStops')
          .values(
            input.stops.map(stop => ({
              dutyId: duty.id,
              stopOrder: stop.stopOrder,
              city: stop.city,
              address: stop.address,
            }))
          )
          .execute();
      }

      return duty;
    });

    const response = new Response(superjson.stringify(result satisfies OutputType));
    setServerSession(response, { ...session, lastAccessed: session.lastAccessed.getTime() });
    return response;
  } catch (error) {
    console.error("Error creating duty:", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), 
      { status: 400 }
    );
  }
}