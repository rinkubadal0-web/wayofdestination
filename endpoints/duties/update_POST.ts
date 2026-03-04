import { schema, OutputType } from "./update_POST.schema";
import superjson from 'superjson';
import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    const result = await db.transaction().execute(async (trx) => {
      // 1. Verify ownership and status
      const existingDuty = await trx
        .selectFrom('duties')
        .select(['posterId', 'status'])
        .where('id', '=', input.dutyId)
        .executeTakeFirst();

      if (!existingDuty) {
        throw new Error("Duty not found");
      }

      if (existingDuty.posterId !== user.id) {
        throw new Error("Not authorized to update this duty");
      }

      if (existingDuty.status !== 'open') {
        throw new Error("Can only update open duties");
      }

      // 2. Calculate new commission
      const commission = Number(input.totalAmount) - Number(input.driverEarn);

      // 3. Update duty record
      const updatedDuty = await trx
        .updateTable('duties')
        .set({
          carTypeId: input.carTypeId,
          rideType: input.rideType,
          dutyDate: input.dutyDate,
          dutyTime: input.dutyTime,
          pickCity: input.pickCity,
          pickAddress: input.pickAddress,
          dropCity: input.dropCity,
          dropAddress: input.dropAddress,
          destinationCity: input.destinationCity || null,
          destinationAddress: input.destinationAddress || null,
          totalAmount: input.totalAmount.toString(),
          driverEarn: input.driverEarn.toString(),
          commission: commission.toString(),
          estimatedDistance: input.estimatedDistance?.toString() || null,
        })
        .where('id', '=', input.dutyId)
        .returningAll()
        .executeTakeFirstOrThrow();

      // 4. Handle stops (Delete old, insert new)
      await trx.deleteFrom('dutyStops').where('dutyId', '=', input.dutyId).execute();

      if (input.stops && input.stops.length > 0) {
        await trx
          .insertInto('dutyStops')
          .values(
            input.stops.map(stop => ({
              dutyId: input.dutyId,
              stopOrder: stop.stopOrder,
              city: stop.city,
              address: stop.address,
            }))
          )
          .execute();
      }

      return updatedDuty;
    });

    return new Response(superjson.stringify(result satisfies OutputType));
  } catch (error) {
    console.error("Error updating duty:", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), 
      { status: 400 }
    );
  }
}