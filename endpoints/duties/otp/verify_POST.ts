import { schema, OutputType } from "./verify_POST.schema";
import superjson from 'superjson';
import { db } from "../../../helpers/db";
import { getServerUserSession } from "../../../helpers/getServerUserSession";
import { setServerSession } from "../../../helpers/getSetServerSession";

export async function handle(request: Request) {
  try {
    const { user, session } = await getServerUserSession(request);

    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    // 1. Fetch duty to verify driver
    const duty = await db
      .selectFrom('duties')
      .select(['assignedDriverId'])
      .where('id', '=', input.dutyId)
      .executeTakeFirst();

    if (!duty) {
      return new Response(superjson.stringify({ error: "Duty not found" }), { status: 404 });
    }

    if (duty.assignedDriverId !== user.id) {
      return new Response(
        superjson.stringify({ error: "Only the assigned driver can verify OTPs" }),
        { status: 403 }
      );
    }

    // 2. Find and update the OTP record
    const result = await db.transaction().execute(async (trx) => {
      // Find matching OTP
      const otpRecord = await trx
        .selectFrom('dutyPassengerOtps')
        .selectAll()
        .where('dutyId', '=', input.dutyId)
        .where('otpCode', '=', input.otpCode)
        .executeTakeFirst();

      if (!otpRecord) {
        throw new Error("Invalid OTP code");
      }

      if (otpRecord.isVerified) {
        throw new Error("OTP already verified");
      }

      // Mark as verified
      const updatedOtp = await trx
        .updateTable('dutyPassengerOtps')
        .set({
          isVerified: true,
          verifiedAt: new Date(),
        })
        .where('id', '=', otpRecord.id)
        .returningAll()
        .executeTakeFirstOrThrow();

      return updatedOtp;
    });

    const response = new Response(superjson.stringify(result satisfies OutputType));
    setServerSession(response, { ...session, lastAccessed: session.lastAccessed.getTime() });
    return response;

  } catch (error) {
    console.error("Error verifying OTP:", error);
    const status = error instanceof Error && error.message.includes("Invalid OTP") ? 400 : 400;
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status }
    );
  }
}