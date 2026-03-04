import { z } from "zod";
import superjson from "superjson";
import { Selectable } from "kysely";
import { Cabs } from "../../helpers/schema";

export const schema = z.object({
  id: z.number(),
  carTypeId: z.number().optional(),
  registrationNumber: z.string().min(1).optional(),
  modelName: z.string().optional(),
  color: z.string().optional(),
  isActive: z.boolean().optional(),
});

export type OutputType = {
  cab: Selectable<Cabs>;
};

export const postUpdateCab = async (
  body: z.infer<typeof schema>,
  init?: RequestInit
): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/cabs/update`, {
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