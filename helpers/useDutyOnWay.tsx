import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postDutyOnWay, InputType, OutputType } from "../endpoints/duties/on-way_POST.schema";

export const useDutyOnWay = () => {
  const queryClient = useQueryClient();

  return useMutation<OutputType, Error, InputType>({
    mutationFn: (data) => postDutyOnWay(data),
    onSuccess: (data) => {
      // Invalidate the specific duty detail query to refresh the page data
      queryClient.invalidateQueries({
        queryKey: ["duties", "detail", data.id],
      });
      // Also invalidate the list so the status update is reflected there
      queryClient.invalidateQueries({
        queryKey: ["duties", "list"],
      });
    },
  });
};