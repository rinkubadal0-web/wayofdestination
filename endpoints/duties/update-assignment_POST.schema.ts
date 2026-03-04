import { z } from "zod";
import superjson from "superjson";
import { Selectable } from "kysely";
import { Duties } from "../../helpers/schema";

export const schema = z.object({
  dutyId: z.number(),
  assignedCabId: z.number().optional(),
  // ID of a system driver (User)
  assignedDriverId: z.number().optional(),
  // ID of an owner driver (OwnerDrivers table)
  assignedOwnerDriverId: z.number().optional(),
});

export type OutputType = {
  duty: Selectable<Duties>;
};

export const postUpdateDutyAssignment = async (
  body: z.infer<typeof schema>,
  init?: RequestInit
): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/duties/update-assignment`, {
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