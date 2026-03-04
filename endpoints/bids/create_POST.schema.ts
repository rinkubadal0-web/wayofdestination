import { z } from "zod";
import superjson from 'superjson';
import { Selectable } from "kysely";
import { Bids } from "../../helpers/schema";

export const schema = z.object({
  dutyId: z.number(),
  offeredDriverEarn: z.number().positive(),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = Selectable<Bids>;

export const createBid = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/bids/create`, {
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