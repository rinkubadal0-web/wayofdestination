import { schema, OutputType } from "./update_POST.schema";
import superjson from 'superjson';
import { db } from "../../../helpers/db";
import { getServerUserSession } from "../../../helpers/getServerUserSession";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);

    if (user.role !== 'admin') {
      return new Response(superjson.stringify({ error: "Unauthorized" }), { status: 403 });
    }

    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    // Check if setting exists, if so update, else insert
    // We assume settingKey is unique or we just update by key
    
    // Try to find existing setting
    const existing = await db
      .selectFrom('adminSettings')
      .select('id')
      .where('settingKey', '=', input.settingKey)
      .executeTakeFirst();

    let result;
    if (existing) {
      result = await db
        .updateTable('adminSettings')
        .set({
          settingValue: input.settingValue,
          updatedAt: new Date()
        })
        .where('id', '=', existing.id)
        .returningAll()
        .executeTakeFirstOrThrow();
    } else {
      result = await db
        .insertInto('adminSettings')
        .values({
          settingKey: input.settingKey,
          settingValue: input.settingValue,
          description: `System setting for ${input.settingKey}`
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    }

    return new Response(superjson.stringify(result satisfies OutputType));
  } catch (error) {
    console.error("Error updating admin setting:", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), 
      { status: 400 }
    );
  }
}