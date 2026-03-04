import { schema, OutputType } from "./delete_POST.schema";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { db } from "../../helpers/db";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    if (user.role !== "admin" && user.role !== "owner") {
      return new Response(
        superjson.stringify({ error: "Unauthorized" }),
        { status: 403 }
      );
    }

    // Check ownership if not admin
    if (user.role !== "admin") {
      const existingCab = await db
        .selectFrom("cabs")
        .select("ownerId")
        .where("id", "=", input.id)
        .executeTakeFirst();

      if (!existingCab || existingCab.ownerId !== user.id) {
        return new Response(
          superjson.stringify({ error: "Unauthorized: You do not own this cab" }),
          { status: 403 }
        );
      }
    }

    // We might want to soft delete or check for dependencies, but for now we'll do a hard delete
    // as per typical CRUD unless specified otherwise. 
    // However, if there are foreign key constraints (like driverAssignments), this might fail.
    // Let's assume we should delete assignments first or rely on cascade if configured.
    // Given the schema doesn't explicitly show cascade, let's try to delete.
    // If it fails due to FK, we should probably just set isActive = false (soft delete) or handle it.
    // For this implementation, let's try hard delete and catch error.
    
    await db.deleteFrom("cabs").where("id", "=", input.id).execute();

    return new Response(superjson.stringify({ success: true } satisfies OutputType));
  } catch (error) {
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 400 }
    );
  }
}