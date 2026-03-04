import { useMutation, useQueryClient } from "@tanstack/react-query";
import { completeDuty } from "../endpoints/duties/complete_POST.schema";

export const useCompleteDuty = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dutyId: number) => completeDuty({ dutyId }),
    onSuccess: (data) => {
      // Invalidate the specific duty detail query to refresh the page data
      queryClient.invalidateQueries({
        queryKey: ["duties", "detail", data.id],
      });
    },
  });
};