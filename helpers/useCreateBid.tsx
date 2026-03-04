import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createBid, InputType, OutputType } from "../endpoints/bids/create_POST.schema";

export const useCreateBid = () => {
  const queryClient = useQueryClient();
  
  return useMutation<OutputType, Error, InputType>({
    mutationFn: (data) => createBid(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["duties", "detail", variables.dutyId] });
    },
  });
};