import { schema, OutputType } from "./create_POST.schema";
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
        superjson.stringify({ error: "Unauthorized: Only admins and owners can create cabs" }),
        { status: 403 }
      );
    }

    // Determine ownerId: Admin can set it, otherwise it's the current user
    let ownerId = user.id;
    if (user.role === "admin" && input.ownerId) {
      ownerId = input.ownerId;
    }

    const cab = await db
      .insertInto("cabs")
      .values({
        carTypeId: input.carTypeId,
        registrationNumber: input.registrationNumber,
        modelName: input.modelName ?? null,
        color: input.color ?? null,
        ownerId: ownerId,
        isActive: true,
        createdAt: new Date(),
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    return new Response(superjson.stringify({ cab } satisfies OutputType));
  } catch (error) {
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 400 }
    );
  }
}