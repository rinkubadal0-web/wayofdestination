import { schema, OutputType } from "./status_GET.schema";
import { db } from "../../../helpers/db";
import { getServerUserSession } from "../../../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);

    // 1. Get Global Setting
    const setting = await db
      .selectFrom("adminSettings")
      .select("settingValue")
      .where("settingKey", "=", "subscription_enabled")
      .executeTakeFirst();
    const subscriptionEnabled = setting?.settingValue === "true";

    // 2. Get Active Subscription
    const now = new Date();
    const subscription = await db
      .selectFrom("driverSubscriptions")
      .innerJoin(
        "subscriptionPlans",
        "driverSubscriptions.planId",
        "subscriptionPlans.id"
      )
      .select([
        "driverSubscriptions.id as subscriptionId",
        "driverSubscriptions.expiresAt",
        "driverSubscriptions.purchasedAt",
        "subscriptionPlans.name as planName",
        "subscriptionPlans.description as planDescription",
        "subscriptionPlans.price as planPrice",
        "subscriptionPlans.durationHours",
      ])
      .where("driverId", "=", user.id)
      .where("driverSubscriptions.isActive", "=", true)
      .where("driverSubscriptions.expiresAt", ">", now)
      .orderBy("driverSubscriptions.expiresAt", "desc") // Get the one expiring latest
      .executeTakeFirst();

    const response: OutputType = {
      subscriptionEnabled,
      hasActiveSubscription: !!subscription,
      subscription: subscription
        ? {
            ...subscription,
            planPrice: parseFloat(subscription.planPrice as string),
          }
        : undefined,
    };

    return new Response(superjson.stringify(response satisfies OutputType));
  } catch (error) {
    console.error("Error fetching subscription status:", error);
    return new Response(
      superjson.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      { status: 500 }
    );
  }
}