import { useQuery, UseQueryOptions } from "@tanstack/react-query";
import { getDutiesList, InputType } from "../endpoints/duties/list_GET.schema";

export const useDutiesList = (
  input: Partial<InputType> = { status: 'open' },
  options?: Omit<UseQueryOptions<Awaited<ReturnType<typeof getDutiesList>>, Error>, 'queryKey' | 'queryFn'>
) => {
  return useQuery({
    queryKey: ["duties", "list", input.status, input.forUserId, input.postedByUserId, input.dutyType, input.searchCity, input.rangeKm, input.driverLat, input.driverLng],
    queryFn: () => getDutiesList(input as InputType),
    enabled: input !== undefined,
    ...options,
  });
};