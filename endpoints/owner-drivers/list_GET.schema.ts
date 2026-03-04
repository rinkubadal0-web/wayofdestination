import { z } from "zod";
import superjson from "superjson";
import { Selectable } from "kysely";
import { OwnerDrivers } from "../../helpers/schema";

export const schema = z.object({});

export type OutputType = {
  drivers: Selectable<OwnerDrivers>[];
};

export const getOwnerDriversList = async (
  _body: z.infer<typeof schema> = {},
  init?: RequestInit
): Promise<OutputType> => {
  const result = await fetch(`/_api/owner-drivers/list`, {
    method: "GET",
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