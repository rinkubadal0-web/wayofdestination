import { schema, OutputType } from "./cancel_POST.schema";
import superjson from 'superjson';
import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    const result = await db.transaction().execute(async (trx) => {
      // 1. Fetch duty details
      const duty = await trx
        .selectFrom('duties')
        .select(['id', 'posterId', 'assignedDriverId', 'status'])
        .where('id', '=', input.dutyId)
        .executeTakeFirst();

      if (!duty) {
        throw new Error("Duty not found");
      }

      // 2. Logic for Poster
      if (duty.posterId === user.id) {
        // Delete related records first to avoid FK constraints issues (if cascade isn't set)
        await trx.deleteFrom('bids').where('dutyId', '=', duty.id).execute();
        await trx.deleteFrom('dutyStops').where('dutyId', '=', duty.id).execute();
        await trx.deleteFrom('duties').where('id', '=', duty.id).execute();

        return {
          success: true,
          deleted: true,
          cancelled: false,
          chargeDeducted: 0
        };
      }

      // 3. Logic for Assigned Driver
      if (duty.assignedDriverId === user.id) {
        if (duty.status !== 'accepted') {
          throw new Error("Can only cancel accepted duties");
        }

        // Get cancellation charge
        const setting = await trx
          .selectFrom('adminSettings')
          .select('settingValue')
          .where('settingKey', '=', 'cancellation_charge')
          .executeTakeFirst();
        
        const chargeAmount = setting ? Number(setting.settingValue) : 0;

        // Deduct from wallet
        if (chargeAmount > 0) {
          await trx
            .updateTable('users')
            .set((eb) => ({
              walletBalance: eb('walletBalance', '-', chargeAmount.toString())
            }))
            .where('id', '=', user.id)
            .execute();

          // Record transaction
          await trx
            .insertInto('walletTransactions')
            .values({
              userId: user.id,
              amount: (-chargeAmount).toString(),
              transactionType: 'cancellation_fee',
              description: `Cancellation fee for duty #${duty.id}`,
              referenceId: duty.id
            })
            .execute();
        }

        // Update duty status
        await trx
          .updateTable('duties')
          .set({ status: 'cancelled' })
          .where('id', '=', duty.id)
          .execute();

        return {
          success: true,
          deleted: false,
          cancelled: true,
          chargeDeducted: chargeAmount
        };
      }

      throw new Error("Not authorized to cancel this duty");
    });

    return new Response(superjson.stringify(result satisfies OutputType));
  } catch (error) {
    console.error("Error cancelling duty:", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), 
      { status: 400 }
    );
  }
}