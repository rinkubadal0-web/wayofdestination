import { useMutation, useQueryClient } from "@tanstack/react-query";
import superjson from "superjson";
import { SERVICE_CATEGORIES_KEY } from "./useServiceCategories";

// Since no specific update endpoint schema was provided in the context but the requirement asks for it,
// we are implementing a generic mutation hook that assumes an update endpoint exists or will be implemented.
// In a real scenario, we would define the schema file first.

export function useAdminServiceCategoriesMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: any) => {
      // Assuming a standard update endpoint pattern based on other admin endpoints
      const result = await fetch(`/_api/admin/service-categories/update`, {
        method: "POST",
        body: superjson.stringify(data),
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!result.ok) {
        const errorObject = superjson.parse<{ error: string }>(await result.text());
        throw new Error(errorObject.error || "Failed to update category");
      }
      
      return superjson.parse(await result.text());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SERVICE_CATEGORIES_KEY });
    },
  });
}