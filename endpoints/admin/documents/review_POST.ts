import { schema, OutputType } from "./review_POST.schema";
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

    const documentToReview = await db
      .selectFrom("driverDocuments")
      .select(["id", "driverId"])
      .where("id", "=", input.documentId)
      .executeTakeFirst();

    if (!documentToReview) {
      return new Response(superjson.stringify({ error: "Document not found" }), { status: 404 });
    }

    const updatedDoc = await db
      .updateTable("driverDocuments")
      .set({
        status: input.status,
        adminNotes: input.adminNotes || null,
        reviewedAt: new Date(),
        reviewedBy: user.id,
      })
      .where("id", "=", input.documentId)
      .returningAll()
      .executeTakeFirstOrThrow();

    // Check overall user approval status based on active and required documents
    const requiredTypes = await db
      .selectFrom("documentTypes")
      .select("id")
      .where("isRequired", "=", true)
      .where("isActive", "=", true)
      .execute();

    const driverDocs = await db
      .selectFrom("driverDocuments")
      .selectAll()
      .where("driverId", "=", documentToReview.driverId)
      .execute();

    let hasRejected = false;
    let allApproved = true;

    for (const rt of requiredTypes) {
      const dDoc = driverDocs.find((d) => d.documentTypeId === rt.id);
      if (!dDoc) {
        allApproved = false;
      } else if (dDoc.status === "rejected") {
        hasRejected = true;
        allApproved = false;
      } else if (dDoc.status !== "approved") {
        allApproved = false;
      }
    }

    let newApprovalStatus: "approved" | "pending" | "rejected" = "pending";
    if (hasRejected) {
      newApprovalStatus = "rejected";
    } else if (allApproved) {
      newApprovalStatus = "approved";
    }

    await db
      .updateTable("users")
      .set({ approvalStatus: newApprovalStatus })
      .where("id", "=", documentToReview.driverId)
      .execute();

    return new Response(
      superjson.stringify({ success: true, driverDocument: updatedDoc } satisfies OutputType),
      { status: 200 }
    );
  } catch (error) {
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500 }
    );
  }
}