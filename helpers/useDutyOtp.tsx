import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getOtpList, OutputType as ListOutputType } from "../endpoints/duties/otp/list_GET.schema";
import { generateOtp, InputType as GenerateInputType, OutputType as GenerateOutputType } from "../endpoints/duties/otp/generate_POST.schema";
import { verifyOtp, InputType as VerifyInputType, OutputType as VerifyOutputType } from "../endpoints/duties/otp/verify_POST.schema";

export const useOtpList = (dutyId: number, enabled: boolean = true) => {
  return useQuery<ListOutputType, Error>({
    queryKey: ["duties", "otp", "list", dutyId],
    queryFn: () => getOtpList(dutyId),
    enabled: !!dutyId && enabled,
    refetchInterval: 10000,
  });
};

export const useGenerateOtp = () => {
  const queryClient = useQueryClient();

  return useMutation<GenerateOutputType, Error, GenerateInputType>({
    mutationFn: (data) => generateOtp(data),
    onSuccess: (_, variables) => {
      // Refresh the OTP list
      queryClient.invalidateQueries({
        queryKey: ["duties", "otp", "list"],
      });
      // Refresh duty details to update booked seat count
      queryClient.invalidateQueries({
        queryKey: ["duties", "detail", variables.dutyId],
      });
    },
  });
};

export const useVerifyOtp = () => {
  const queryClient = useQueryClient();

  return useMutation<VerifyOutputType, Error, VerifyInputType>({
    mutationFn: (data) => verifyOtp(data),
    onSuccess: (_, variables) => {
      // Refresh the OTP list to show verified status
      queryClient.invalidateQueries({
        queryKey: ["duties", "otp", "list"],
      });
      // Optionally refresh detail if needed, though usually just list is enough for verification status
      queryClient.invalidateQueries({
        queryKey: ["duties", "detail", variables.dutyId],
      });
    },
  });
};