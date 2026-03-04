import { z } from "zod";
import superjson from "superjson";
import { Selectable } from "kysely";
import { OwnerDrivers } from "../../helpers/schema";

export const schema = z.object({
  driverName: z.string().min(1, "Driver name is required"),
  driverPhone: z.string().optional(),
  driverPhotoUrl: z.string().optional(),
  licenseNumber: z.string().optional(),
});

export type OutputType = {
  driver: Selectable<OwnerDrivers>;
};

export const postCreateOwnerDriver = async (
  body: z.infer<typeof schema>,
  init?: RequestInit
): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/owner-drivers/create`, {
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