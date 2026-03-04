import { z } from "zod";
import superjson from 'superjson';
import { Selectable } from "kysely";
import { DutyPassengerOtps } from "../../../helpers/schema";

export const schema = z.object({
  dutyId: z.number(),
  passengerName: z.string().min(1),
  passengerPhone: z.string().optional(),
  stopOrder: z.number().int().positive().optional(),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = Selectable<DutyPassengerOtps>;

export const generateOtp = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/duties/otp/generate`, {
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