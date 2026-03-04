import { schema, OutputType } from "./update_POST.schema";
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

    const updatedCarType = await db
      .updateTable("carTypes")
      .set({
        name: input.name,
      })
      .where("id", "=", input.id)
      .returningAll()
      .executeTakeFirst();

    if (!updatedCarType) {
      return new Response(
        superjson.stringify({ error: "Car type not found" }),
        { status: 404 }
      );
    }

    return new Response(
      superjson.stringify({
        carType: updatedCarType,
        message: "Car type updated successfully",
      } satisfies OutputType),
      { status: 200 }
    );
  } catch (error) {
    console.error("Error updating car type:", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500 }
    );
  }
}