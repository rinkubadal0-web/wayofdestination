import { schema, OutputType } from "./list_GET.schema";
import superjson from "superjson";
import { db } from "../../../helpers/db";
import { getServerUserSession } from "../../../helpers/getServerUserSession";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);

    if (user.role !== "driver" && user.role !== "owner") {
      return new Response(superjson.stringify({ error: "Unauthorized" }), { status: 403 });
    }

    const documentTypes = await db
      .selectFrom("documentTypes")
      .selectAll()
      .where("isActive", "=", true)
      .orderBy("sortOrder", "asc")
      .execute();

    const driverDocuments = await db
      .selectFrom("driverDocuments")
      .selectAll()
      .where("driverId", "=", user.id)
      .execute();

    return new Response(
      superjson.stringify({ documentTypes, driverDocuments } satisfies OutputType),
      { status: 200 }
    );
  } catch (error) {
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500 }
    );
  }
}