import { z } from "zod";
import superjson from 'superjson';
import { Selectable } from "kysely";
import { DutyPassengerOtps } from "../../../helpers/schema";

export const schema = z.object({
  dutyId: z.number(),
  otpCode: z.string().length(6),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = Selectable<DutyPassengerOtps>;

export const verifyOtp = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/duties/otp/verify`, {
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