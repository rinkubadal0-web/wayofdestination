import { schema, OutputType } from "./create_POST.schema";
import superjson from 'superjson';
import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { setServerSession } from "../../helpers/getSetServerSession";
import { getUserStatus } from "../../helpers/commtactApi";

const DEFAULT_MIN_WALLET_BALANCE = 500;

async function getMinWalletBalance(): Promise<number> {
  const setting = await db
    .selectFrom("adminSettings")
    .select("settingValue")
    .where("settingKey", "=", "min_wallet_balance")
    .executeTakeFirst();
  if (setting?.settingValue) {
    const parsed = parseFloat(setting.settingValue);
    if (!isNaN(parsed) && parsed >= 0) return parsed;
  }
  return DEFAULT_MIN_WALLET_BALANCE;
}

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
        console.warn("Failed to check COMMTACT user status, allowing bid creation to proceed:", error);
      }
    }

    // Check if user is approved
    if (user.approvalStatus !== 'approved') {
      return new Response(
        superjson.stringify({ error: "Only approved users can place bids" }),
        { status: 403 }
      );
    }

    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    // Fetch duty to calculate commission and validate
    const duty = await db
      .selectFrom('duties')
      .select(['totalAmount', 'status', 'posterId', 'carTypeId', 'rideType'])
      .where('id', '=', input.dutyId)
      .executeTakeFirst();

    if (!duty) {
      return new Response(superjson.stringify({ error: "Duty not found" }), { status: 404 });
    }

    if (duty.status !== 'open') {
      return new Response(
        superjson.stringify({ error: "Cannot bid on a duty that is not open" }),
        { status: 400 }
      );
    }

    // Check if user is bidding on their own duty
    if (duty.posterId === user.id) {
      return new Response(
        superjson.stringify({ error: "Cannot bid on your own duty" }),
        { status: 400 }
      );
    }

    // Check if duty is outstation (round_trip or tour)
    const isOutstation = duty.rideType === 'round_trip' || duty.rideType === 'tour';

    if (isOutstation) {
      // Check if subscription is enabled globally
      const subscriptionSetting = await db
        .selectFrom("adminSettings")
        .select("settingValue")
        .where("settingKey", "=", "subscription_enabled")
        .executeTakeFirst();
      const subscriptionEnabled = subscriptionSetting?.settingValue === "true";

      if (subscriptionEnabled) {
        // Verify the bidder has an active subscription
        const now = new Date();
        const activeSubscription = await db
          .selectFrom("driverSubscriptions")
          .select("id")
          .where("driverId", "=", user.id)
          .where("isActive", "=", true)
          .where("expiresAt", ">", now)
          .limit(1)
          .executeTakeFirst();

        if (!activeSubscription) {
          return new Response(
            superjson.stringify({ error: "Subscription required to bid on outstation duties" }),
            { status: 403 }
          );
        }
      }
    }

    // Check if user's car types match the duty's car type
    const userCarTypes = await db
      .selectFrom('userCarTypes')
      .select('carTypeId')
      .where('userId', '=', user.id)
      .execute();

    const userCarTypeIds = userCarTypes.map(uct => uct.carTypeId);

    if (!userCarTypeIds.includes(duty.carTypeId)) {
      // Fetch car type names for better error message
      const dutyCarType = await db
        .selectFrom('carTypes')
        .select('name')
        .where('id', '=', duty.carTypeId)
        .executeTakeFirst();

      const userCarTypeNames = userCarTypeIds.length > 0
        ? await db
            .selectFrom('carTypes')
            .select('name')
            .where('id', 'in', userCarTypeIds)
            .execute()
        : [];

      const dutyCarTypeName = dutyCarType?.name ?? 'Unknown';
      const userCarTypeNamesStr = userCarTypeNames.length > 0
        ? userCarTypeNames.map(ct => ct.name).join(', ')
        : 'None';

      return new Response(
        superjson.stringify({
          error: `You can only bid on duties matching your car types. This duty requires ${dutyCarTypeName} but your selected car types are: ${userCarTypeNamesStr}. Update your profile to bid on this duty.`
        }),
        { status: 400 }
      );
    }

    // Fetch dynamic minimum wallet balance from admin settings
    const minWalletBalance = await getMinWalletBalance();
    const walletBalance = Number(user.walletBalance);
    let requiresWalletBalance = false;

    if (user.role === 'owner') {
      // Owners always need minimum wallet balance
      requiresWalletBalance = true;
    } else if (user.role === 'driver') {
      // Check if driver has an active assignment (works under an owner)
      const activeAssignment = await db
        .selectFrom('driverAssignments')
        .select('id')
        .where('driverId', '=', user.id)
        .where('isActive', '=', true)
        .limit(1)
        .executeTakeFirst();

      // If no active assignment, driver is independent and needs wallet balance
      if (!activeAssignment) {
        requiresWalletBalance = true;
      }
    }

    // Apply wallet balance check if required
    if (requiresWalletBalance && walletBalance < minWalletBalance) {
      return new Response(
        superjson.stringify({
          error: `Insufficient wallet balance. Minimum required: ₹${minWalletBalance}`
        }),
        { status: 400 }
      );
    }

    // Calculate commission: offeredCommission = duty.totalAmount - offeredDriverEarn
    const offeredCommission = Number(duty.totalAmount) - input.offeredDriverEarn;

    const result = await db
      .insertInto('bids')
      .values({
        dutyId: input.dutyId,
        bidderId: user.id,
        bidderName: user.displayName,
        offeredDriverEarn: input.offeredDriverEarn.toString(),
        offeredCommission: offeredCommission.toString(),
        status: 'pending'
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    const response = new Response(superjson.stringify(result satisfies OutputType));
    setServerSession(response, { ...session, lastAccessed: session.lastAccessed.getTime() });
    return response;
  } catch (error) {
    console.error("Error creating bid:", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 400 }
    );
  }
}