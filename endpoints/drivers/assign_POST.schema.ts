import { z } from "zod";
import superjson from "superjson";
import { Selectable } from "kysely";
import { DriverAssignments } from "../../helpers/schema";

export const schema = z.object({
  cabId: z.number(),
  driverId: z.number(),
});

export type OutputType = {
  assignment: Selectable<DriverAssignments>;
};

export const postAssignDriver = async (
  body: z.infer<typeof schema>,
  init?: RequestInit
): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/drivers/assign`, {
    method: "POST",
    body: superjson.stringify(validatedInput),
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!result.ok) {
    const errorObject = superjson.parse<{ error: string }>(await result.text());
    throw new Error(errorObject.error);
  }
  return superjson.parse<OutputType>(await result.text());
};