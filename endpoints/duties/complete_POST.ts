import { schema, OutputType } from "./complete_POST.schema";
import superjson from 'superjson';
import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { setServerSession } from "../../helpers/getSetServerSession";
import { sql } from "kysely";

export async function handle(request: Request) {
  try {
    // 1. Get current user from session
    const { user, session } = await getServerUserSession(request);

    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    // 2. Find the duty by ID
    const duty = await db
      .selectFrom('duties')
      .selectAll()
      .where('id', '=', input.dutyId)
      .executeTakeFirst();

    if (!duty) {
      return new Response(
        superjson.stringify({ error: "Duty not found" }), 
        { status: 404 }
      );
    }

    // 3. Verify duty status is "accepted"
    if (duty.status !== 'accepted' && duty.status !== 'on_way') {
      return new Response(
        superjson.stringify({ error: "Only accepted or on-way duties can be completed" }), 
        { status: 400 }
      );
    }

    // 4. Verify current user is the assigned driver (NOT the poster)
    const isAssignedDriver = duty.assignedDriverId === user.id;

    if (!isAssignedDriver) {
      return new Response(
        superjson.stringify({ error: "Only the assigned driver can complete this duty" }), 
        { status: 403 }
      );
    }

    if (!duty.assignedDriverId || !duty.posterId) {
      return new Response(
        superjson.stringify({ error: "Duty is missing required assignment information" }), 
        { status: 400 }
      );
    }

    // 5. Perform wallet transactions and update duty status in a transaction
    const result = await db.transaction().execute(async (trx) => {
      const commissionAmount = parseFloat(duty.commission);

      // Deduct commission from driver's wallet
      await trx
        .updateTable('users')
        .set({
          walletBalance: sql`wallet_balance - ${commissionAmount}`,
        })
        .where('id', '=', duty.assignedDriverId!)
        .execute();

      // Create debit transaction for driver
      await trx
        .insertInto('walletTransactions')
        .values({
          userId: duty.assignedDriverId!,
          amount: (-commissionAmount).toString(),
          transactionType: 'debit',
          description: `Commission for Duty #${duty.id}`,
          referenceId: duty.id,
          createdAt: new Date(),
        })
        .execute();

      // Add commission to poster's wallet
      await trx
        .updateTable('users')
        .set({
          walletBalance: sql`wallet_balance + ${commissionAmount}`,
        })
        .where('id', '=', duty.posterId!)
        .execute();

      // Create credit transaction for poster
      await trx
        .insertInto('walletTransactions')
        .values({
          userId: duty.posterId!,
          amount: commissionAmount.toString(),
          transactionType: 'credit',
          description: `Commission received for Duty #${duty.id}`,
          referenceId: duty.id,
          createdAt: new Date(),
        })
        .execute();

      // Update duty status to "completed"
      const updatedDuty = await trx
        .updateTable('duties')
        .set({ status: 'completed' })
        .where('id', '=', input.dutyId)
        .returningAll()
        .executeTakeFirstOrThrow();

      return updatedDuty;
    });

    console.log(`Duty #${duty.id} completed. Commission of ${duty.commission} transferred from driver ${duty.assignedDriverId} to poster ${duty.posterId}`);

    // 6. Return success message with updated duty
    const response = new Response(superjson.stringify(result satisfies OutputType));
    
    // Refresh session
    setServerSession(response, { ...session, lastAccessed: session.lastAccessed.getTime() });
    
    return response;

  } catch (error) {
    console.error("Error completing duty:", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), 
      { status: 400 }
    );
  }
}