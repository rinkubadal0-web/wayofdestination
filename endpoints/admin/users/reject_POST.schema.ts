import { z } from "zod";
import { User } from "../../../helpers/User";
import superjson from "superjson";

export const schema = z.object({
  userId: z.number(),
  reason: z.string().optional(),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = {
  user: User;
  message: string;
};

export const postRejectUser = async (
  body: InputType,
  init?: RequestInit
): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/admin/users/reject`, {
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