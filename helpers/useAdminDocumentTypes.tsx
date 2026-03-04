import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getAdminDocumentTypes } from "../endpoints/admin/document-types/list_GET.schema";
import { updateAdminDocumentType, InputType as UpdateInputType } from "../endpoints/admin/document-types/update_POST.schema";

export const ADMIN_DOCUMENT_TYPES_QUERY_KEY = ["admin", "documentTypes"] as const;

export const useAdminDocumentTypes = () => {
  return useQuery({
    queryKey: ADMIN_DOCUMENT_TYPES_QUERY_KEY,
    queryFn: () => getAdminDocumentTypes(),
  });
};

export const useUpdateAdminDocumentType = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateInputType) => updateAdminDocumentType(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_DOCUMENT_TYPES_QUERY_KEY });
    },
  });
};