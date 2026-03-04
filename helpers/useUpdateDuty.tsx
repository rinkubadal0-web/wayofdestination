import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateDuty, InputType, OutputType } from "../endpoints/duties/update_POST.schema";

export const useUpdateDuty = () => {
  const queryClient = useQueryClient();
  
  return useMutation<OutputType, Error, InputType>({
    mutationFn: (data) => updateDuty(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["duties", "list"] });
      queryClient.invalidateQueries({ queryKey: ["duties", "detail", data.id] });
    },
  });
};