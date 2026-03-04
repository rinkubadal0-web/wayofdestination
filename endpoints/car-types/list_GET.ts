import { schema, OutputType } from "./list_GET.schema";
import superjson from 'superjson';
import { db } from "../../helpers/db";

export async function handle(request: Request) {
  try {
    // No input validation needed for this GET request as schema is empty object
    
    const carTypes = await db
      .selectFrom('carTypes')
      .select(['id', 'name'])
      .orderBy('name', 'asc')
      .execute();

    return new Response(superjson.stringify(carTypes satisfies OutputType));
  } catch (error) {
    return new Response(superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), { status: 500 });
  }
}