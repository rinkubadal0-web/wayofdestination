import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createDuty, InputType, OutputType } from "../endpoints/duties/create_POST.schema";

export const useCreateDuty = () => {
  const queryClient = useQueryClient();
  
  return useMutation<OutputType, Error, InputType>({
    mutationFn: (data) => createDuty(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["duties", "list"] });
    },
  });
};