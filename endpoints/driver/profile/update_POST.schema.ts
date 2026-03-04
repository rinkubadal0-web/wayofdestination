import { z } from "zod";
import { DriverProfile } from "../../../helpers/DriverProfile";
import superjson from "superjson";

export const schema = z.object({
  displayName: z.string().min(1, "Name is required").optional(),
  phone: z.string().min(10, "Phone number must be at least 10 digits").optional(),
  driverPhotoUrl: z.string().url("Invalid URL").optional().nullable(),
  carPhotoUrl: z.string().url("Invalid URL").optional().nullable(),
  carNumber: z.string().min(1, "Car number is required").optional().nullable(),
  carBrandName: z.string().min(1, "Car brand is required").optional().nullable(),
  carModelName: z.string().min(1, "Car model is required").optional().nullable(),
  carTypeId: z.number().int().positive().optional().nullable(),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = {
  profile: DriverProfile;
  message: string;
};

export const postUpdateDriverProfile = async (
  body: InputType,
  init?: RequestInit
): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/driver/profile/update`, {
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