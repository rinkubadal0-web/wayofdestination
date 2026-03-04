import { z } from "zod";
import superjson from 'superjson';
import { Selectable } from "kysely";
import { Duties, RideTypeArrayValues } from "../../helpers/schema";

export const schema = z.object({
  carTypeId: z.number(),
  rideType: z.enum(RideTypeArrayValues),
  dutyDate: z.date(),
  dutyTime: z.string(),
  pickCity: z.string().min(1),
  pickAddress: z.string().min(1),
  pickLat: z.number().optional(),
  pickLng: z.number().optional(),
  dropCity: z.string().min(1),
  dropAddress: z.string().min(1),
  dropLat: z.number().optional(),
  dropLng: z.number().optional(),
  destinationCity: z.string().min(1).optional(),
  destinationAddress: z.string().min(1).optional(),
  totalAmount: z.number().positive(),
  driverEarn: z.number().positive(),
  estimatedDistance: z.number().positive().optional(),
  totalSeats: z.number().int().min(1).max(50).optional(),
  stops: z.array(z.object({
    stopOrder: z.number().int().positive(),
    city: z.string().min(1),
    address: z.string().min(1),
  })).max(10).optional(),
}).refine(
  (data) => {
    // If rideType is round_trip, destination fields must be provided
    if (data.rideType === 'round_trip') {
      return !!(data.destinationCity && data.destinationAddress);
    }
    return true;
  },
  {
    message: "Destination city and address are required for round trip rides",
    path: ["destinationCity"],
  }
);

export type InputType = z.infer<typeof schema>;

export type OutputType = Selectable<Duties>;

export const createDuty = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/duties/create`, {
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