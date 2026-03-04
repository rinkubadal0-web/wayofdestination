import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getOwnerDriversList } from "../endpoints/owner-drivers/list_GET.schema";
import { postCreateOwnerDriver } from "../endpoints/owner-drivers/create_POST.schema";
import { postUpdateOwnerDriver } from "../endpoints/owner-drivers/update_POST.schema";
import { postDeleteOwnerDriver } from "../endpoints/owner-drivers/delete_POST.schema";
import { postUpdateDutyAssignment } from "../endpoints/duties/update-assignment_POST.schema";

export const OWNER_DRIVERS_LIST_KEY = ["owner-drivers", "list"];

export function useOwnerDriversList() {
  return useQuery({
    queryKey: OWNER_DRIVERS_LIST_KEY,
    queryFn: () => getOwnerDriversList(),
  });
}

export function useCreateOwnerDriver() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postCreateOwnerDriver,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: OWNER_DRIVERS_LIST_KEY });
    },
  });
}

export function useUpdateOwnerDriver() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postUpdateOwnerDriver,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: OWNER_DRIVERS_LIST_KEY });
    },
  });
}

export function useDeleteOwnerDriver() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postDeleteOwnerDriver,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: OWNER_DRIVERS_LIST_KEY });
    },
  });
}

export function useUpdateDutyAssignment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postUpdateDutyAssignment,
    onSuccess: () => {
      // Invalidate duties list to show updated assignments
      queryClient.invalidateQueries({ queryKey: ["duties"] });
      // Also invalidate specific duty detail if needed, though usually covered by list or specific key
    },
  });
}