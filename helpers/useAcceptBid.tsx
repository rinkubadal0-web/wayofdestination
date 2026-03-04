import { useMutation, useQueryClient } from "@tanstack/react-query";
import { acceptBid, InputType, OutputType } from "../endpoints/bids/accept_POST.schema";

export const useAcceptBid = () => {
  const queryClient = useQueryClient();

  return useMutation<OutputType, Error, InputType>({
    mutationFn: (data) => acceptBid(data),
    onSuccess: () => {
      // Invalidate all duty related queries to ensure consistency across the UI
      queryClient.invalidateQueries({ queryKey: ["duties", "list"] });
      queryClient.invalidateQueries({ queryKey: ["duties", "detail"] });

      // Invalidate wallet queries as accepting a bid involves financial transactions
      queryClient.invalidateQueries({ queryKey: ["wallet", "balance"] });
      queryClient.invalidateQueries({ queryKey: ["wallet", "transactions"] });
    },
  });
};