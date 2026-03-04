import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getAdminUsersList, InputType as ListInput } from "../../endpoints/admin/users/list_GET.schema";
import { postApproveUser, InputType as ApproveInput } from "../../endpoints/admin/users/approve_POST.schema";
import { postRejectUser, InputType as RejectInput } from "../../endpoints/admin/users/reject_POST.schema";

export const ADMIN_USERS_QUERY_KEY = ["admin", "users"] as const;

export const useAdminUsersList = (params: ListInput) => {
  return useQuery({
    queryKey: [...ADMIN_USERS_QUERY_KEY, params],
    queryFn: () => getAdminUsersList(params),
  });
};

export const useApproveUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ApproveInput) => postApproveUser(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_USERS_QUERY_KEY });
    },
  });
};

export const useRejectUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: RejectInput) => postRejectUser(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_USERS_QUERY_KEY });
    },
  });
};