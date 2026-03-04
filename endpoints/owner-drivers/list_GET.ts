import { schema, OutputType } from "./list_GET.schema";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { db } from "../../helpers/db";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);

    if (user.role !== "owner") {
      return new Response(
        superjson.stringify({ error: "Unauthorized: Only owners can list their drivers" }),
        { status: 403 }
      );
    }

    const drivers = await db
      .selectFrom("ownerDrivers")
      .selectAll()
      .where("ownerId", "=", user.id)
      .where("isActive", "is not", false) // Show active and null (legacy) but not explicitly false
      .orderBy("createdAt", "desc")
      .execute();

    return new Response(
      superjson.stringify({ drivers } satisfies OutputType)
    );
  } catch (error) {
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 400 }
    );
  }
}