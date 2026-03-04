import { schema, OutputType } from "./list_GET.schema";
import superjson from 'superjson';
import { db } from "../../../helpers/db";
import { getServerUserSession } from "../../../helpers/getServerUserSession";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    
    const url = new URL(request.url);
    const dutyIdParam = url.searchParams.get('dutyId');
    
    if (!dutyIdParam) {
      throw new Error("dutyId query parameter is required");
    }

    const input = schema.parse({
      dutyId: Number(dutyIdParam)
    });

    // 1. Fetch duty to check authorization
    const duty = await db
      .selectFrom('duties')
      .select(['posterId', 'assignedDriverId'])
      .where('id', '=', input.dutyId)
      .executeTakeFirst();

    if (!duty) {
      return new Response(superjson.stringify({ error: "Duty not found" }), { status: 404 });
    }

    const isPoster = duty.posterId === user.id;
    const isDriver = duty.assignedDriverId === user.id;

    if (!isPoster && !isDriver) {
      return new Response(
        superjson.stringify({ error: "Unauthorized to view OTPs for this duty" }),
        { status: 403 }
      );
    }

    // 2. Fetch all OTPs for this duty
    const otps = await db
      .selectFrom('dutyPassengerOtps')
      .selectAll()
      .where('dutyId', '=', input.dutyId)
      .orderBy('stopOrder', 'asc')
      .orderBy('createdAt', 'desc')
      .execute();

    return new Response(superjson.stringify(otps satisfies OutputType));

  } catch (error) {
    console.error("Error listing OTPs:", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 400 }
    );
  }
}