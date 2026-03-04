import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getCabsList } from "../endpoints/cabs/list_GET.schema";
import { postCreateCab } from "../endpoints/cabs/create_POST.schema";
import { postUpdateCab } from "../endpoints/cabs/update_POST.schema";
import { postDeleteCab } from "../endpoints/cabs/delete_POST.schema";

export const CABS_LIST_KEY = ["cabs", "list"];

export function useCabsList() {
  return useQuery({
    queryKey: CABS_LIST_KEY,
    queryFn: () => getCabsList(),
  });
}

export function useCreateCab() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postCreateCab,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CABS_LIST_KEY });
    },
  });
}

export function useUpdateCab() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postUpdateCab,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CABS_LIST_KEY });
    },
  });
}

export function useDeleteCab() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postDeleteCab,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CABS_LIST_KEY });
    },
  });
}