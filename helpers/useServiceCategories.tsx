import { useQuery } from "@tanstack/react-query";
import { getServiceCategories } from "../endpoints/service-categories/list_GET.schema";

export const SERVICE_CATEGORIES_KEY = ["serviceCategories", "list"];

export function useServiceCategories() {
  return useQuery({
    queryKey: SERVICE_CATEGORIES_KEY,
    queryFn: () => getServiceCategories(),
    staleTime: 1000 * 60 * 60, // 1 hour, these don't change often
  });
}