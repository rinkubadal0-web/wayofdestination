import { z } from "zod";
import superjson from 'superjson';

export const schema = z.object({
  dutyId: z.number(),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = {
  latitude: number;
  longitude: number;
  heading: number | null;
  speed: number | null;
  updatedAt: Date;
} | null;

export const getDriverLocation = async (dutyId: number, init?: RequestInit): Promise<OutputType> => {
  const result = await fetch(`/_api/driver-location/get?dutyId=${dutyId}`, {
    method: "GET",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  
  if (!result.ok) {
    // Handle 404 specifically if needed, but usually we just want the error text
    const errorObject = superjson.parse<{ error: string }>(await result.text());
    throw new Error(errorObject.error);
  }
  
  return superjson.parse<OutputType>(await result.text());
};