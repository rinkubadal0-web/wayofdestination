import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postAdminAddFunds } from "../endpoints/admin/wallet/add-funds_POST.schema";
import { postAdminDeductFunds } from "../endpoints/admin/wallet/deduct-funds_POST.schema";
import { AUTH_QUERY_KEY } from "./useAuth";
import { toast } from "sonner";

export const useAdminWalletMutations = () => {
  const queryClient = useQueryClient();

  const addFundsMutation = useMutation({
    mutationFn: postAdminAddFunds,
    onSuccess: (data, variables) => {
      toast.success(`Successfully added funds. New balance: ${data.newBalance}`);
      // Invalidate relevant queries. 
      // Note: If we are viewing a specific user's details, we might need to invalidate that too.
      // For now, we invalidate the auth session in case the admin is adding funds to themselves,
      // and we suggest invalidating user-specific queries in the calling component.
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
    onError: (error: Error) => {
      toast.error(`Failed to add funds: ${error.message}`);
    },
  });

  const deductFundsMutation = useMutation({
    mutationFn: postAdminDeductFunds,
    onSuccess: (data, variables) => {
      toast.success(`Successfully deducted funds. New balance: ${data.newBalance}`);
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
    onError: (error: Error) => {
      toast.error(`Failed to deduct funds: ${error.message}`);
    },
  });

  return {
    addFunds: addFundsMutation.mutateAsync,
    isAdding: addFundsMutation.isPending,
    deductFunds: deductFundsMutation.mutateAsync,
    isDeducting: deductFundsMutation.isPending,
  };
};