import { useQuery } from "@tanstack/react-query";
import { getDutyDetail } from "../endpoints/duties/detail_GET.schema";

export const useDutyDetail = (id: number) => {
  return useQuery({
    queryKey: ["duties", "detail", id],
    queryFn: () => getDutyDetail(id),
    enabled: !!id,
    refetchInterval: 5000,
  });
};