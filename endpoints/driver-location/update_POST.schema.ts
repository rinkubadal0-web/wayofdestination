import { z } from "zod";
import superjson from 'superjson';

export const schema = z.object({
  dutyId: z.number(),
  latitude: z.number(),
  longitude: z.number(),
  heading: z.number().optional(),
  speed: z.number().optional(),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = {
  success: boolean;
  updatedAt: Date;
};

export const updateDriverLocation = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  // Use superjson for date handling if needed, though input here is simple numbers
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/driver-location/update`, {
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