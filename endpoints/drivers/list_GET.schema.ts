import { z } from "zod";
import superjson from "superjson";
import { Selectable } from "kysely";
import { Users } from "../../helpers/schema";

export const schema = z.object({});

// We only return relevant public info for drivers
export type DriverInfo = Pick<Selectable<Users>, "id" | "displayName" | "email" | "phone" | "avatarUrl" | "approvalStatus">;

export type OutputType = {
  drivers: DriverInfo[];
};

export const getDriversList = async (
  _body: z.infer<typeof schema> = {},
  init?: RequestInit
): Promise<OutputType> => {
  const result = await fetch(`/_api/drivers/list`, {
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