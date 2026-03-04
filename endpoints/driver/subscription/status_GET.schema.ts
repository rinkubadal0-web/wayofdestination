import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({});

export type InputType = z.infer<typeof schema>;

export type OutputType = {
  subscriptionEnabled: boolean;
  hasActiveSubscription: boolean;
  subscription?: {
    subscriptionId: number;
    expiresAt: Date;
    purchasedAt: Date;
    planName: string;
    planDescription: string | null;
    planPrice: number;
    durationHours: number;
  };
};

export const getSubscriptionStatus = async (
  _body: InputType = {},
  init?: RequestInit
): Promise<OutputType> => {
  const result = await fetch(`/_api/driver/subscription/status`, {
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