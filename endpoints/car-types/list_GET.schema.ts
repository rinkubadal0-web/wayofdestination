import { z } from "zod";
import superjson from 'superjson';
import { Selectable } from "kysely";
import { CarTypes } from "../../helpers/schema";

export const schema = z.object({});

export type InputType = z.infer<typeof schema>;

export type OutputType = Pick<Selectable<CarTypes>, 'id' | 'name'>[];

export const getCarTypesList = async (init?: RequestInit): Promise<OutputType> => {
  const result = await fetch(`/_api/car-types/list`, {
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