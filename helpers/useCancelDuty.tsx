import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cancelDuty, InputType, OutputType } from "../endpoints/duties/cancel_POST.schema";

export const useCancelDuty = () => {
  const queryClient = useQueryClient();
  
  return useMutation<OutputType, Error, InputType>({
    mutationFn: (data) => cancelDuty(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["duties", "list"] });
      queryClient.invalidateQueries({ queryKey: ["duties", "detail", variables.dutyId] });
      // Also invalidate wallet balance if a charge was deducted
      queryClient.invalidateQueries({ queryKey: ["auth", "session"] });
    },
  });
};