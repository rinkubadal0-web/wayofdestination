import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getSubscriptionStatus } from "../endpoints/driver/subscription/status_GET.schema";
import { purchaseSubscription } from "../endpoints/driver/subscription/purchase_POST.schema";
import { getAdminSubscriptionPlans } from "../endpoints/admin/subscription-plans/list_GET.schema";
import { updateSubscriptionPlan } from "../endpoints/admin/subscription-plans/update_POST.schema";

export const SUBSCRIPTION_STATUS_KEY = ["subscription", "status"];
export const ADMIN_SUBSCRIPTION_PLANS_KEY = ["admin", "subscriptionPlans"];

// Driver Hooks
export function useSubscriptionStatus() {
  return useQuery({
    queryKey: SUBSCRIPTION_STATUS_KEY,
    queryFn: () => getSubscriptionStatus(),
  });
}

export function usePurchaseSubscription() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: purchaseSubscription,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SUBSCRIPTION_STATUS_KEY });
      // Also invalidate wallet since balance changed
      queryClient.invalidateQueries({ queryKey: ["wallet"] }); 
    },
  });
}

// Admin Hooks
export function useAdminSubscriptionPlans() {
  return useQuery({
    queryKey: ADMIN_SUBSCRIPTION_PLANS_KEY,
    queryFn: () => getAdminSubscriptionPlans(),
  });
}

export function useUpdateSubscriptionPlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateSubscriptionPlan,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_SUBSCRIPTION_PLANS_KEY });
      // Invalidate status too as it might affect 'subscriptionEnabled' flag
      queryClient.invalidateQueries({ queryKey: SUBSCRIPTION_STATUS_KEY });
    },
  });
}