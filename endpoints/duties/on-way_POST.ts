import { schema, OutputType } from "./on-way_POST.schema";
import superjson from 'superjson';
import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { setServerSession } from "../../helpers/getSetServerSession";

export async function handle(request: Request) {
  try {
    const { user, session } = await getServerUserSession(request);

    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    // Fetch duty to verify ownership and status
    const duty = await db
      .selectFrom('duties')
      .selectAll()
      .where('id', '=', input.dutyId)
      .executeTakeFirst();

    if (!duty) {
      return new Response(
        superjson.stringify({ error: "Duty not found" }),
        { status: 404 }
      );
    }

    // Verify status is accepted
    if (duty.status !== 'accepted') {
      return new Response(
        superjson.stringify({ error: `Duty must be in 'accepted' status to start. Current status: ${duty.status}` }),
        { status: 400 }
      );
    }

    // Verify user is the assigned driver
    if (duty.assignedDriverId !== user.id) {
      return new Response(
        superjson.stringify({ error: "Only the assigned driver can change status to 'On Way'" }),
        { status: 403 }
      );
    }

    // Update status to 'on_way'
    const updatedDuty = await db
      .updateTable('duties')
      .set({ status: 'on_way' })
      .where('id', '=', input.dutyId)
      .returningAll()
      .executeTakeFirstOrThrow();

    const response = new Response(superjson.stringify(updatedDuty satisfies OutputType));
    setServerSession(response, { ...session, lastAccessed: session.lastAccessed.getTime() });
    return response;

  } catch (error) {
    console.error("Error setting duty to on-way:", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 400 }
    );
  }
}