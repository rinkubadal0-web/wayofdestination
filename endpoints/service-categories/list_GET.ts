import { schema, OutputType } from "./list_GET.schema";
import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    await getServerUserSession(request);

    // Fetch active service categories ordered by sort_order
    const categories = await db
      .selectFrom("serviceCategories")
      .select([
        "id",
        "name",
        "displayName",
        "iconName",
        "isActive",
        "sortOrder",
      ])
      .where("isActive", "=", true)
      .orderBy("sortOrder", "asc")
      .execute();

    return new Response(superjson.stringify(categories satisfies OutputType));
  } catch (error) {
    console.error("Error fetching service categories:", error);
    return new Response(
      superjson.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      { status: 500 }
    );
  }
}