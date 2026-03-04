import { schema, OutputType } from "./generate_POST.schema";
import superjson from 'superjson';
import { db } from "../../../helpers/db";
import { getServerUserSession } from "../../../helpers/getServerUserSession";
import { setServerSession } from "../../../helpers/getSetServerSession";
import { sql } from "kysely";

export async function handle(request: Request) {
  try {
    const { user, session } = await getServerUserSession(request);

    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    // Transaction to ensure seat count and OTP generation are atomic
    const result = await db.transaction().execute(async (trx) => {
      // 1. Fetch duty with lock
      const duty = await trx
        .selectFrom('duties')
        .selectAll()
        .where('id', '=', input.dutyId)
        .forUpdate() // Lock row to prevent race conditions on bookedSeats
        .executeTakeFirst();

      if (!duty) {
        throw new Error("Duty not found");
      }

      // 2. Auth check: Poster or Assigned Driver
      const isPoster = duty.posterId === user.id;
      const isDriver = duty.assignedDriverId === user.id;

      if (!isPoster && !isDriver) {
        throw new Error("Only the poster or assigned driver can generate OTPs");
      }

      // 3. Status check
      if (duty.status !== 'accepted' && duty.status !== 'on_way') {
        throw new Error(`Cannot generate OTP for duty with status: ${duty.status}`);
      }

      // 4. Capacity check
      if (duty.bookedSeats >= duty.totalSeats) {
        throw new Error("Duty is fully booked. Cannot add more passengers.");
      }

      // 5. Generate 6-digit OTP
      const otpCode = Math.floor(100000 + Math.random() * 900000).toString();

      // 6. Insert OTP record
      const otpRecord = await trx
        .insertInto('dutyPassengerOtps')
        .values({
          dutyId: duty.id,
          passengerName: input.passengerName,
          passengerPhone: input.passengerPhone || null,
          stopOrder: input.stopOrder || null,
          otpCode: otpCode,
          isVerified: false,
          createdAt: new Date(), // Explicitly set createdAt
        })
        .returningAll()
        .executeTakeFirstOrThrow();

      // 7. Increment booked seats
      await trx
        .updateTable('duties')
        .set({
          bookedSeats: sql`booked_seats + 1`
        })
        .where('id', '=', duty.id)
        .execute();

      return otpRecord;
    });

    const response = new Response(superjson.stringify(result satisfies OutputType));
    setServerSession(response, { ...session, lastAccessed: session.lastAccessed.getTime() });
    return response;

  } catch (error) {
    console.error("Error generating OTP:", error);
        const errorMsg = error instanceof Error ? error.message : "Unknown error";
    let status = 400;
    if (errorMsg.includes("not found")) status = 404;
    else if (errorMsg.includes("Only the poster")) status = 403;

    return new Response(
      superjson.stringify({ error: errorMsg }),
      { status }
    );
  }
}