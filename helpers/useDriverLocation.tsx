import { useQuery } from "@tanstack/react-query";
import { getDriverLocation } from "../endpoints/driver-location/get_GET.schema";

export const useDriverLocation = (dutyId: number, enabled: boolean = true) => {
  return useQuery({
    queryKey: ["driver-location", dutyId],
    queryFn: () => getDriverLocation(dutyId),
    enabled: !!dutyId && enabled,
    refetchInterval: 8000, // Poll every 8 seconds
    // Don't retry too much if 404 (no location yet)
    retry: (failureCount, error) => {
       // Stop retrying if we've failed a few times, usually implies persistent issue or auth fail
       if (failureCount > 2) return false;
       return true;
    }
  });
};