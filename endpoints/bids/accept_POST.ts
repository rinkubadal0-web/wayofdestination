import { schema, OutputType } from "./accept_POST.schema";
import superjson from 'superjson';
import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { setServerSession } from "../../helpers/getSetServerSession";
import { Transaction } from "kysely";
import { DB } from "../../helpers/schema";

export async function handle(request: Request) {
  try {
    // Require authentication
    const { user, session } = await getServerUserSession(request);

    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    const result = await db.transaction().execute(async (trx: Transaction<DB>) => {
      // 1. Get the bid to verify it exists and get dutyId and bidderId
      const bid = await trx
        .selectFrom('bids')
        .select(['dutyId', 'status', 'bidderId', 'offeredCommission'])
        .where('id', '=', input.bidId)
        .executeTakeFirst();

      if (!bid) {
        throw new Error("Bid not found");
      }

      if (bid.status !== 'pending') {
        throw new Error("Can only accept pending bids");
      }

      // 2. Verify duty exists and check authorization
      const duty = await trx
        .selectFrom('duties')
        .select(['status', 'posterId'])
        .where('id', '=', bid.dutyId)
        .executeTakeFirst();
      
      if (!duty) {
        throw new Error("Duty not found");
      }

      if (duty.status !== 'open') {
        throw new Error("Duty is no longer open");
      }

      // Check if user is authorized (must be duty poster or admin)
      if (user.role !== 'admin' && duty.posterId !== user.id) {
        throw new Error("Unauthorized: Only the duty poster or admin can accept bids");
      }

      // 3. Check bidder's wallet balance
      if (!bid.bidderId) {
        throw new Error("Bid does not have an associated bidder");
      }

      const bidder = await trx
        .selectFrom('users')
        .select(['walletBalance'])
        .where('id', '=', bid.bidderId)
        .executeTakeFirst();

      if (!bidder) {
        throw new Error("Bidder not found");
      }

      const commission = Number(bid.offeredCommission);
      const currentBalance = Number(bidder.walletBalance);

      if (currentBalance < commission) {
        throw new Error("Bidder has insufficient wallet balance to accept this bid");
      }

      // 4. Deduct commission from bidder's wallet
      await trx
        .updateTable('users')
        .set({ 
          walletBalance: (currentBalance - commission).toString() 
        })
        .where('id', '=', bid.bidderId)
        .execute();

      // 5. Create wallet transaction record for bidder
      await trx
        .insertInto('walletTransactions')
        .values({
          userId: bid.bidderId,
          amount: (-commission).toString(),
          transactionType: 'commission_deduction',
          description: `Commission deducted for accepted bid on duty #${bid.dutyId}`,
          referenceId: input.bidId,
        })
        .execute();

      // 6. Add commission to poster's wallet
      if (!duty.posterId) {
        throw new Error("Duty does not have an associated poster");
      }

      const poster = await trx
        .selectFrom('users')
        .select(['walletBalance'])
        .where('id', '=', duty.posterId)
        .executeTakeFirst();

      if (!poster) {
        throw new Error("Poster not found");
      }

      const posterBalance = Number(poster.walletBalance);
      
      await trx
        .updateTable('users')
        .set({ 
          walletBalance: (posterBalance + commission).toString() 
        })
        .where('id', '=', duty.posterId)
        .execute();

      // 7. Create wallet transaction record for poster
      await trx
        .insertInto('walletTransactions')
        .values({
          userId: duty.posterId,
          amount: commission.toString(),
          transactionType: 'commission_earned',
          description: `Commission earned from accepted bid on duty #${bid.dutyId}`,
          referenceId: input.bidId,
        })
        .execute();

      // 8. Update the accepted bid status
      const updatedBid = await trx
        .updateTable('bids')
        .set({ status: 'accepted' })
        .where('id', '=', input.bidId)
        .returningAll()
        .executeTakeFirstOrThrow();

      // 9. Reject all other bids for this duty
      await trx
        .updateTable('bids')
        .set({ status: 'rejected' })
        .where('dutyId', '=', bid.dutyId)
        .where('id', '!=', input.bidId)
        .execute();

      // 10. Update duty status to accepted and set assigned driver/cab
      const dutyUpdate: {
        status: 'accepted';
        assignedDriverId: number;
        assignedCabId?: number;
      } = { 
        status: 'accepted',
        assignedDriverId: input.assignedDriverId ?? bid.bidderId ?? 0
      };
      
      if (input.assignedCabId !== undefined) {
        dutyUpdate.assignedCabId = input.assignedCabId;
      }

      // Validate that we have a valid assignedDriverId
      if (!dutyUpdate.assignedDriverId) {
        throw new Error("Cannot accept bid: no valid driver ID available");
      }

      await trx
        .updateTable('duties')
        .set(dutyUpdate)
        .where('id', '=', bid.dutyId)
        .execute();

      return updatedBid;
    });

    const response = new Response(superjson.stringify(result satisfies OutputType));
    setServerSession(response, { ...session, lastAccessed: session.lastAccessed.getTime() });
    return response;
  } catch (error) {
    console.error("Error accepting bid:", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), 
      { status: 400 }
    );
  }
}