import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  id: z.number().optional(), // If present, updates existing plan
  name: z.string().min(1).optional(),
  price: z.number().min(0).optional(),
  durationHours: z.number().min(1).optional(),
  description: z.string().optional(),
  isActive: z.boolean().optional(),
  subscriptionEnabled: z.boolean().optional(), // Helper to toggle global setting
});

export type InputType = z.infer<typeof schema>;

export type OutputType = {
  success: boolean;
};

export const updateSubscriptionPlan = async (
  body: InputType,
  init?: RequestInit
): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/admin/subscription-plans/update`, {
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