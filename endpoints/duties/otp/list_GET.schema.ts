import { z } from "zod";
import superjson from 'superjson';
import { Selectable } from "kysely";
import { DutyPassengerOtps } from "../../../helpers/schema";

export const schema = z.object({
  dutyId: z.number(),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = Selectable<DutyPassengerOtps>[];

export const getOtpList = async (dutyId: number, init?: RequestInit): Promise<OutputType> => {
  const result = await fetch(`/_api/duties/otp/list?dutyId=${dutyId}`, {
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