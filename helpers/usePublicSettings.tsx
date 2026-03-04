import { useQuery } from "@tanstack/react-query";
import { getPublicSettings } from "../endpoints/settings/public_GET.schema";

export const PUBLIC_SETTINGS_QUERY_KEY = ["settings", "public"] as const;

export function usePublicSettings() {
  return useQuery({
    queryKey: PUBLIC_SETTINGS_QUERY_KEY,
    queryFn: async () => {
      return await getPublicSettings();
    },
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes as settings don't change often
  });
}