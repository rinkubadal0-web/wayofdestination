import { useQuery } from "@tanstack/react-query";
import { getCarTypesList } from "../endpoints/car-types/list_GET.schema";

export const useCarTypesList = () => {
  return useQuery({
    queryKey: ["carTypes", "list"],
    queryFn: () => getCarTypesList(),
  });
};