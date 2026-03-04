import { z } from "zod";
import superjson from "superjson";
import { Selectable } from "kysely";
import { Cabs } from "../../helpers/schema";

export const schema = z.object({
  carTypeId: z.number(),
  registrationNumber: z.string().min(1, "Registration number is required"),
  modelName: z.string().optional(),
  color: z.string().optional(),
  // Admin can specify ownerId, otherwise defaults to current user
  ownerId: z.number().optional(),
});

export type OutputType = {
  cab: Selectable<Cabs>;
};

export const postCreateCab = async (
  body: z.infer<typeof schema>,
  init?: RequestInit
): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/cabs/create`, {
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