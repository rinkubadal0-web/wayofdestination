import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getDriverDocuments } from "../endpoints/driver/documents/list_GET.schema";
import { submitDriverDocument, InputType as SubmitInputType } from "../endpoints/driver/documents/submit_POST.schema";
import { reviewDriverDocument, InputType as ReviewInputType } from "../endpoints/admin/documents/review_POST.schema";

export const DRIVER_DOCUMENTS_QUERY_KEY = ["driver", "documents"] as const;

export const useDriverDocuments = () => {
  return useQuery({
    queryKey: DRIVER_DOCUMENTS_QUERY_KEY,
    queryFn: () => getDriverDocuments(),
  });
};

export const useSubmitDriverDocument = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: SubmitInputType) => submitDriverDocument(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DRIVER_DOCUMENTS_QUERY_KEY });
    },
  });
};

export const useReviewDriverDocument = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: ReviewInputType) => reviewDriverDocument(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DRIVER_DOCUMENTS_QUERY_KEY });
      // We might want to also invalidate user details query if the approval status changed.
    },
  });
};