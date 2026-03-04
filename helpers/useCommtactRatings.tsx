import { useQuery } from "@tanstack/react-query";
import * as commtactApi from "./commtactApi";

/**
 * Query key for COMMTACT ratings.
 */
export const COMMTACT_RATINGS_KEY = ["commtact", "ratings"] as const;

/**
 * A React Query hook to fetch user ratings from the COMMTACT API.
 * 
 * @param userId - The ID of the user whose ratings to fetch. If null, the query is disabled.
 * @returns The query result containing averageRating, totalRatings, and the list of ratings.
 */
export function useCommtactRatings(userId: number | null) {
  return useQuery({
    queryKey: [...COMMTACT_RATINGS_KEY, userId],
    queryFn: async () => {
      if (userId === null) {
        throw new Error("User ID is required to fetch ratings");
      }
      return await commtactApi.getUserRatings(userId);
    },
    enabled: userId !== null,
    staleTime: 5 * 60 * 1000, // Ratings are relatively stable, 5 mins fresh
  });
}