import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  postAdminAddFunds,
  schema as adminAddFundsSchema,
} from "../endpoints/admin/wallet/add-funds_POST.schema";
import { z } from "zod";
import { toast } from "sonner";

export const useAdminAddFunds = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: z.infer<typeof adminAddFundsSchema>) =>
      postAdminAddFunds(data),
    onSuccess: (data, variables) => {
      toast.success(`Successfully added funds to user ID ${variables.userId}`);
      
      // Invalidate queries related to users list (admin view)
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      
      // Invalidate specific user wallet queries if we have a pattern for them
      // Assuming a pattern like ['wallet', userId] or similar might exist in the future
      queryClient.invalidateQueries({ queryKey: ["wallet", variables.userId] });
    },
    onError: (error) => {
      toast.error(`Failed to add funds: ${error.message}`);
    },
  });
};