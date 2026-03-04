import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getDriversList } from "../endpoints/drivers/list_GET.schema";
import { postAssignDriver } from "../endpoints/drivers/assign_POST.schema";
import { postUnassignDriver } from "../endpoints/drivers/unassign_POST.schema";
import { CABS_LIST_KEY } from "./cabHooks";

export const DRIVERS_LIST_KEY = ["drivers", "list"];

export function useDriversList() {
  return useQuery({
    queryKey: DRIVERS_LIST_KEY,
    queryFn: () => getDriversList(),
  });
}

export function useAssignDriver() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postAssignDriver,
    onSuccess: () => {
      // Invalidate cabs list to show updated driver assignment
      queryClient.invalidateQueries({ queryKey: CABS_LIST_KEY });
    },
  });
}

export function useUnassignDriver() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postUnassignDriver,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CABS_LIST_KEY });
    },
  });
}