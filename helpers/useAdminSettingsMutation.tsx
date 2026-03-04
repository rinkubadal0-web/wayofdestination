import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  updateAdminSetting,
  InputType,
  OutputType,
} from "../endpoints/admin/settings/update_POST.schema";

export const useAdminSettingsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<OutputType, Error, InputType>({
    mutationFn: (data) => updateAdminSetting(data),
    onSuccess: () => {
      toast.success("Settings updated successfully");
      // Invalidate the settings query to refresh the data in the UI
      queryClient.invalidateQueries({ queryKey: ["admin", "settings"] });
    },
    onError: (error) => {
      console.error("Failed to update admin settings:", error);
      toast.error(error.message || "Failed to update settings");
    },
  });
};