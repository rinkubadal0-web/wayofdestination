import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getAdminUserProfile } from "../endpoints/admin/users/profile_GET.schema";
import { postUpdateAdminUserProfile, InputType as UpdateInputType } from "../endpoints/admin/users/profile/update_POST.schema";
import { toast } from "sonner";

export const ADMIN_USER_PROFILE_QUERY_KEY = (userId: number) => ["admin", "users", "profile", userId] as const;

export function useAdminUserProfile(userId: number) {
  return useQuery({
    queryKey: ADMIN_USER_PROFILE_QUERY_KEY(userId),
    queryFn: async () => {
      const result = await getAdminUserProfile({ userId });
      return result.profile;
    },
    enabled: !!userId && !isNaN(userId),
  });
}

export function useUpdateAdminUserProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: UpdateInputType) => {
      return await postUpdateAdminUserProfile(data);
    },
    onSuccess: (data, variables) => {
      toast.success(data.message);
      queryClient.setQueryData(ADMIN_USER_PROFILE_QUERY_KEY(variables.userId), data.profile);
      // Invalidate the main users list as well since details might have changed
      queryClient.invalidateQueries({ queryKey: ["admin", "users", "list"] });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to update user profile");
    },
  });
}