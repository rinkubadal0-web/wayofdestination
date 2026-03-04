import { z } from "zod";
import superjson from "superjson";
import { Selectable } from "kysely";
import { Cabs, CarTypes, Users } from "../../helpers/schema";

export const schema = z.object({});

export type CabWithDetails = Selectable<Cabs> & {
  carTypeName: string;
  assignedDriver: {
    id: number;
    displayName: string;
    phone: string | null;
  } | null;
};

export type OutputType = {
  cabs: CabWithDetails[];
};

export const getCabsList = async (
  _body: z.infer<typeof schema> = {},
  init?: RequestInit
): Promise<OutputType> => {
  const result = await fetch(`/_api/cabs/list`, {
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