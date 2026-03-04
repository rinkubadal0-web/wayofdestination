import { schema, OutputType } from "./delete_POST.schema";
import { getServerUserSession } from "../../../helpers/getServerUserSession";
import { db } from "../../../helpers/db";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user: currentUser } = await getServerUserSession(request);

    if (currentUser.role !== "admin") {
      return new Response(
        superjson.stringify({ error: "Unauthorized: Admin access required" }),
        { status: 403 }
      );
    }

    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    // Check if car type is in use before deleting
    const usageCount = await db
      .selectFrom("cabs")
      .where("carTypeId", "=", input.id)
      .select((eb) => eb.fn.count("id").as("count"))
      .executeTakeFirst();

    if (usageCount && Number(usageCount.count) > 0) {
      return new Response(
        superjson.stringify({ error: "Cannot delete car type because it is assigned to existing cabs." }),
        { status: 400 }
      );
    }

    const result = await db
      .deleteFrom("carTypes")
      .where("id", "=", input.id)
      .executeTakeFirst();

    if (Number(result.numDeletedRows) === 0) {
      return new Response(
        superjson.stringify({ error: "Car type not found" }),
        { status: 404 }
      );
    }

    return new Response(
      superjson.stringify({
        success: true,
        message: "Car type deleted successfully",
      } satisfies OutputType),
      { status: 200 }
    );
  } catch (error) {
    console.error("Error deleting car type:", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500 }
    );
  }
}