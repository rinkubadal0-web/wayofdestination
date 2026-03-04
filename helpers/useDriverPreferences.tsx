import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getDriverPreferences } from "../endpoints/driver/preferences/get_GET.schema";
import { updateDriverPreferences } from "../endpoints/driver/preferences/update_POST.schema";

export const DRIVER_PREFERENCES_KEY = ["driver", "preferences"];

export function useDriverPreferences() {
  return useQuery({
    queryKey: DRIVER_PREFERENCES_KEY,
    queryFn: () => getDriverPreferences(),
  });
}

export function useUpdateDriverPreferences() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateDriverPreferences,
    onSuccess: (data) => {
      queryClient.setQueryData(DRIVER_PREFERENCES_KEY, data);
    },
  });
}