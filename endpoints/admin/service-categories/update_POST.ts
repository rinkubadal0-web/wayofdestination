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
      // 1. Update the category itself
      await trx
        .updateTable("serviceCategories")
        .set({
          displayName: input.displayName,
          iconName: input.iconName,
          isActive: input.isActive,
          sortOrder: input.sortOrder,
        })
        .where("id", "=", input.categoryId)
        .execute();

      // 2. Update or Insert vehicles/pricing if provided
      if (input.vehicles && input.vehicles.length > 0) {
        for (const v of input.vehicles) {
          // Check if a mapping exists for this category + carType
          const existing = await trx
            .selectFrom("serviceCategoryVehicles")
            .select("id")
            .where("serviceCategoryId", "=", input.categoryId)
            .where("carTypeId", "=", v.carTypeId)
            .executeTakeFirst();

          if (existing) {
            await trx
              .updateTable("serviceCategoryVehicles")
              .set({
                baseFare: v.baseFare.toString(),
                perKmRate: v.perKmRate.toString(),
                isActive: v.isActive,
              })
              .where("id", "=", existing.id)
              .execute();
          } else {
            await trx
              .insertInto("serviceCategoryVehicles")
              .values({
                serviceCategoryId: input.categoryId,
                carTypeId: v.carTypeId,
                baseFare: v.baseFare.toString(),
                perKmRate: v.perKmRate.toString(),
                isActive: v.isActive ?? true,
              })
              .execute();
          }
        }
      }
    });

    return new Response(
      superjson.stringify({ success: true } satisfies OutputType)
    );
  } catch (error) {
    console.error("Error updating service category:", error);
    return new Response(
      superjson.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      { status: 500 }
    );
  }
}