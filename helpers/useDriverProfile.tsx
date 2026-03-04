import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getDriverProfile } from "../endpoints/driver/profile_GET.schema";
import { DriverProfile } from "./DriverProfile";
import { postUpdateDriverProfile, InputType as UpdateInputType } from "../endpoints/driver/profile/update_POST.schema";
import { toast } from "sonner";

export const DRIVER_PROFILE_QUERY_KEY = ["driver", "profile"] as const;

export function useDriverProfile() {
  return useQuery({
    queryKey: DRIVER_PROFILE_QUERY_KEY,
    queryFn: async () => {
      const result = await getDriverProfile();
      return result.profile;
    },
  });
}

export function useUpdateDriverProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: UpdateInputType) => {
      return await postUpdateDriverProfile(data);
    },
    onSuccess: (data) => {
      toast.success(data.message);
      queryClient.setQueryData(DRIVER_PROFILE_QUERY_KEY, data.profile);
      // Also invalidate auth session as user details might have changed (e.g. displayName)
      queryClient.invalidateQueries({ queryKey: ["auth", "session"] });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to update profile");
    },
  });
}