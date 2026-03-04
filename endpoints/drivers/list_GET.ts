import { schema, OutputType } from "./list_GET.schema";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { db } from "../../helpers/db";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    await getServerUserSession(request); // Authentication check

    // List all approved drivers
    // Note: In a real app, owners might only see drivers they have a relationship with,
    // but the requirement says "For owners: returns available drivers".
    // We'll assume this means all approved drivers in the system are available for assignment.
    
    const drivers = await db
      .selectFrom("users")
      .select(["id", "displayName", "email", "phone", "avatarUrl", "approvalStatus"])
      .where("role", "=", "driver")
      .where("approvalStatus", "=", "approved")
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