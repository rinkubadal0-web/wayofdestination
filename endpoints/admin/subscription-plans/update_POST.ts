import { schema, OutputType } from "./update_POST.schema";
import { db } from "../../../helpers/db";
import { getServerUserSession } from "../../../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);

    if (user.role !== "admin") {
      return new Response(
        superjson.stringify({ error: "Unauthorized: Admin access required" }),
        { status: 403 }
      );
    }

    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    await db.transaction().execute(async (trx) => {
      // 1. Handle global setting if provided
      if (input.subscriptionEnabled !== undefined) {
        // Check if setting exists
        const existing = await trx
          .selectFrom("adminSettings")
          .select("id")
          .where("settingKey", "=", "subscription_enabled")
          .executeTakeFirst();

        const val = input.subscriptionEnabled ? "true" : "false";

        if (existing) {
          await trx
            .updateTable("adminSettings")
            .set({ settingValue: val, updatedAt: new Date() })
            .where("id", "=", existing.id)
            .execute();
        } else {
          await trx
            .insertInto("adminSettings")
            .values({
              settingKey: "subscription_enabled",
              settingValue: val,
              description: "Master switch for driver subscriptions",
            })
            .execute();
        }
      }

      // 2. Handle Plan update/create
      if (input.id) {
        // Update
        await trx
          .updateTable("subscriptionPlans")
          .set({
            name: input.name,
                        price: (input.price ?? 0).toString(),
            durationHours: input.durationHours,
            description: input.description,
            isActive: input.isActive,
            updatedAt: new Date(),
          })
          .where("id", "=", input.id)
          .execute();
      } else if (input.name && input.price !== undefined && input.durationHours) {
        // Create new
        await trx
          .insertInto("subscriptionPlans")
          .values({
            name: input.name,
                        price: (input.price ?? 0).toString(),
            durationHours: input.durationHours,
            description: input.description ?? null,
            isActive: input.isActive ?? true,
          })
          .execute();
      }
    });

    return new Response(
      superjson.stringify({ success: true } satisfies OutputType)
    );
  } catch (error) {
    console.error("Error updating subscription plan:", error);
    return new Response(
      superjson.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      { status: 500 }
    );
  }
}