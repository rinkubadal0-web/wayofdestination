import { z } from "zod";
import { UserRoleArrayValues, ApprovalStatusArrayValues } from "../../../helpers/schema";
import { User } from "../../../helpers/User";
import superjson from "superjson";

export const schema = z.object({
  page: z.number().min(1).default(1),
  pageSize: z.number().min(1).max(100).default(20),
  role: z.enum(UserRoleArrayValues).optional(),
  approvalStatus: z.enum(ApprovalStatusArrayValues).optional(),
  search: z.string().optional(), // Search by name or email
});

export type InputType = z.infer<typeof schema>;

export type OutputType = {
  users: User[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export const getAdminUsersList = async (
  params: InputType,
  init?: RequestInit
): Promise<OutputType> => {
  // Convert params to URLSearchParams
  const searchParams = new URLSearchParams();
  searchParams.set("page", params.page.toString());
  searchParams.set("pageSize", params.pageSize.toString());
  if (params.role) searchParams.set("role", params.role);
  if (params.approvalStatus) searchParams.set("approvalStatus", params.approvalStatus);
  if (params.search) searchParams.set("search", params.search);

  const result = await fetch(`/_api/admin/users/list?${searchParams.toString()}`, {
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