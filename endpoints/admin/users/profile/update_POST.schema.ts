import { z } from "zod";
import { DriverProfile } from "../../../../helpers/DriverProfile";
import { UserRoleArrayValues, ApprovalStatusArrayValues } from "../../../../helpers/schema";
import superjson from "superjson";

export const schema = z.object({
  userId: z.number().int().positive(),
  displayName: z.string().min(1, "Name is required").optional(),
  phone: z.string().min(10, "Phone number must be at least 10 digits").optional(),
  email: z.string().email("Invalid email").optional(),
  role: z.enum(UserRoleArrayValues).optional(),
  approvalStatus: z.enum(ApprovalStatusArrayValues).optional(),
  
  // Photos as base64 strings or URLs
  avatarUrl: z.string().optional().nullable(),
  driverPhotoUrl: z.string().optional().nullable(),
  carPhotoUrl: z.string().optional().nullable(),
  
  // Vehicle details
  carNumber: z.string().optional().nullable(),
  carBrandName: z.string().optional().nullable(),
  carModelName: z.string().optional().nullable(),
  carTypeId: z.number().int().positive().optional().nullable(),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = {
  profile: DriverProfile;
  message: string;
};

export const postUpdateAdminUserProfile = async (
  body: InputType,
  init?: RequestInit
): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/admin/users/profile/update`, {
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