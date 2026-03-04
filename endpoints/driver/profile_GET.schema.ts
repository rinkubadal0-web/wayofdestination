import { z } from "zod";
import { DriverProfile } from "../../helpers/DriverProfile";
import superjson from "superjson";

// No input parameters needed as we use the session
export const schema = z.object({});

export type OutputType = {
  profile: DriverProfile;
};

export const getDriverProfile = async (
  _body: z.infer<typeof schema> = {},
  init?: RequestInit
): Promise<OutputType> => {
  const result = await fetch(`/_api/driver/profile`, {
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