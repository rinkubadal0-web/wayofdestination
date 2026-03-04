import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getUserCarTypes } from "../endpoints/user/car-types_GET.schema";
import {
  postUpdateUserCarTypes,
  InputType as UpdateInputType,
} from "../endpoints/user/car-types/update_POST.schema";
import { toast } from "sonner";

export const USER_CAR_TYPES_QUERY_KEY = ["user", "car-types"] as const;

export function useUserCarTypes() {
  return useQuery({
    queryKey: USER_CAR_TYPES_QUERY_KEY,
    queryFn: async () => {
      const result = await getUserCarTypes();
      return result.carTypeIds;
    },
  });
}

export function useUpdateUserCarTypes() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: UpdateInputType) => {
      return await postUpdateUserCarTypes(data);
    },
    onSuccess: (data) => {
      toast.success("Car types updated successfully");
      queryClient.setQueryData(USER_CAR_TYPES_QUERY_KEY, data.carTypeIds);
      queryClient.invalidateQueries({ queryKey: USER_CAR_TYPES_QUERY_KEY });
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Failed to update car types"
      );
    },
  });
}