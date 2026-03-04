import { schema, OutputType } from "./detail_GET.schema";
import superjson from 'superjson';
import { db } from "../../helpers/db";

export async function handle(request: Request) {
  try {
    const url = new URL(request.url);
    const idParam = url.searchParams.get('id');
    
    if (!idParam) {
      throw new Error("Duty ID is required");
    }

    const input = schema.parse({
      id: Number(idParam)
    });

    const duty = await db
      .selectFrom('duties')
      .innerJoin('carTypes', 'duties.carTypeId', 'carTypes.id')
      .leftJoin('users as poster', 'duties.posterId', 'poster.id')
      .leftJoin('users as assignedDriver', 'duties.assignedDriverId', 'assignedDriver.id')
      .leftJoin('cabs', 'duties.assignedCabId', 'cabs.id')
      .leftJoin('ownerDrivers', 'duties.assignedOwnerDriverId', 'ownerDrivers.id')
      .select([
        'duties.id',
        'duties.carTypeId',
        'duties.rideType',
        'duties.dutyDate',
        'duties.dutyTime',
        'duties.pickCity',
        'duties.pickAddress',
        'duties.dropCity',
        'duties.dropAddress',
        'duties.destinationCity',
        'duties.destinationAddress',
        'duties.totalAmount',
        'duties.driverEarn',
        'duties.commission',
        'duties.posterName',
        'duties.posterId',
        'duties.assignedDriverId',
        'duties.assignedCabId',
        'duties.assignedOwnerDriverId',
        'duties.status',
        'duties.createdAt',
        'duties.estimatedDistance',
        'duties.pickLat',
        'duties.pickLng',
        'duties.dropLat',
        'duties.dropLng',
        'duties.totalSeats',
        'duties.bookedSeats',
        'carTypes.name as carTypeName',
        'poster.displayName as posterDisplayName',
        'poster.email as posterEmail',
        'poster.phone as posterPhone',
        'assignedDriver.displayName as assignedDriverName',
        'cabs.registrationNumber as assignedCabRegistration',
        'ownerDrivers.driverName as assignedOwnerDriverName',
        'ownerDrivers.driverPhone as assignedOwnerDriverPhone',
      ])
      .where('duties.id', '=', input.id)
      .executeTakeFirst();

    if (!duty) {
      return new Response(superjson.stringify({ error: "Duty not found" }), { status: 404 });
    }

    // Fetch bids for this duty with bidder details
    const bids = await db
      .selectFrom('bids')
      .leftJoin('users as bidder', 'bids.bidderId', 'bidder.id')
      .leftJoin('carTypes as bidderCarType', 'bidder.carTypeId', 'bidderCarType.id')
      .select([
        'bids.id',
        'bids.dutyId',
        'bids.bidderId',
        'bids.bidderName',
        'bids.offeredCommission',
        'bids.offeredDriverEarn',
        'bids.status',
        'bids.createdAt',
        'bidder.phone as bidderPhone',
        'bidder.driverPhotoUrl as bidderDriverPhotoUrl',
        'bidder.carPhotoUrl as bidderCarPhotoUrl',
        'bidder.carNumber as bidderCarNumber',
        'bidder.carModelName as bidderCarModelName',
        'bidder.carBrandName as bidderCarBrandName',
        'bidderCarType.name as bidderCarTypeName'
      ])
      .where('bids.dutyId', '=', input.id)
      .orderBy('bids.createdAt', 'desc')
      .execute();

    // Fetch stops for this duty
    const stops = await db
      .selectFrom('dutyStops')
      .selectAll()
      .where('dutyId', '=', input.id)
      .orderBy('stopOrder', 'asc')
      .execute();

    const result: OutputType = {
      ...duty,
      bids,
      stops
    };

    return new Response(superjson.stringify(result satisfies OutputType));
  } catch (error) {
    console.error("Error fetching duty detail:", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), 
      { status: 500 }
    );
  }
}