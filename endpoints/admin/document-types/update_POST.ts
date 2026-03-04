import { schema, OutputType } from "./update_POST.schema";
import superjson from "superjson";
import { db } from "../../../helpers/db";
import { getServerUserSession } from "../../../helpers/getServerUserSession";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);

    if (user.role !== "admin") {
      return new Response(superjson.stringify({ error: "Unauthorized" }), { status: 403 });
    }

    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    if (input.delete && input.id) {
      await db.deleteFrom("documentTypes").where("id", "=", input.id).execute();
      return new Response(superjson.stringify({ success: true } satisfies OutputType), { status: 200 });
    }

    if (input.id) {
      const updated = await db
        .updateTable("documentTypes")
        .set({
          name: input.name,
          description: input.description,
          isRequired: input.isRequired,
          isActive: input.isActive,
          sortOrder: input.sortOrder,
        })
        .where("id", "=", input.id)
        .returningAll()
        .executeTakeFirstOrThrow();
      return new Response(superjson.stringify({ success: true, documentType: updated } satisfies OutputType), { status: 200 });
    }

    if (!input.name || input.isRequired === undefined || input.isActive === undefined || input.sortOrder === undefined) {
      return new Response(superjson.stringify({ error: "Missing required fields for new document type" }), { status: 400 });
    }

    const inserted = await db
      .insertInto("documentTypes")
      .values({
        name: input.name,
        description: input.description,
        isRequired: input.isRequired,
        isActive: input.isActive,
        sortOrder: input.sortOrder,
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    return new Response(superjson.stringify({ success: true, documentType: inserted } satisfies OutputType), { status: 200 });
  } catch (error) {
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500 }
    );
  }
}