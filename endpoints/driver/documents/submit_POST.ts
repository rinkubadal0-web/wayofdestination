import { schema, OutputType } from "./submit_POST.schema";
import superjson from "superjson";
import { db } from "../../../helpers/db";
import { getServerUserSession } from "../../../helpers/getServerUserSession";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);

    if (user.role !== "driver" && user.role !== "owner") {
      return new Response(superjson.stringify({ error: "Unauthorized" }), { status: 403 });
    }

    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    // Verify document type exists and is active
    const docType = await db
      .selectFrom("documentTypes")
      .select("id")
      .where("id", "=", input.documentTypeId)
      .where("isActive", "=", true)
      .executeTakeFirst();

    if (!docType) {
      return new Response(superjson.stringify({ error: "Invalid document type" }), { status: 400 });
    }

    // Check if a document already exists for this driver and document type
    const existing = await db
      .selectFrom("driverDocuments")
      .select("id")
      .where("driverId", "=", user.id)
      .where("documentTypeId", "=", input.documentTypeId)
      .executeTakeFirst();

    let docResult;
    const now = new Date();

    if (existing) {
      docResult = await db
        .updateTable("driverDocuments")
        .set({
          documentUrl: input.documentUrl,
          status: "pending",
          uploadedAt: now,
          adminNotes: null,
          reviewedBy: null,
          reviewedAt: null,
        })
        .where("id", "=", existing.id)
        .returningAll()
        .executeTakeFirstOrThrow();
    } else {
      docResult = await db
        .insertInto("driverDocuments")
        .values({
          driverId: user.id,
          documentTypeId: input.documentTypeId,
          documentUrl: input.documentUrl,
          status: "pending",
          uploadedAt: now,
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    }

    return new Response(superjson.stringify(docResult satisfies OutputType), { status: 200 });
  } catch (error) {
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500 }
    );
  }
}