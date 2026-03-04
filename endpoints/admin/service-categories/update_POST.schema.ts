import { z } from "zod";
import superjson from "superjson";

export const vehicleSchema = z.object({
  carTypeId: z.number(),
  baseFare: z.number().min(0),
  perKmRate: z.number().min(0),
  isActive: z.boolean().optional(),
});

export const schema = z.object({
  categoryId: z.number(),
  displayName: z.string().optional(),
  iconName: z.string().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().optional(),
  vehicles: z.array(vehicleSchema).optional(),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = {
  success: boolean;
};

export const updateServiceCategory = async (
  body: InputType,
  init?: RequestInit
): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/admin/service-categories/update`, {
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