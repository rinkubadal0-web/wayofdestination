import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getWalletBalance } from "../endpoints/wallet/balance_GET.schema";
import { postAddFunds } from "../endpoints/wallet/add-funds_POST.schema";
import { getWalletTransactions } from "../endpoints/wallet/transactions_GET.schema";
import * as commtactApi from "./commtactApi";

// Query keys
export const WALLET_BALANCE_KEY = ["wallet", "balance"];
export const WALLET_TRANSACTIONS_KEY = ["wallet", "transactions"];
export const COMMTACT_WALLET_BALANCE_KEY = ["commtact", "wallet", "balance"];

// ============================================================================
// COMMTACT API Hooks (Primary - Use these for production)
// ============================================================================

/**
 * Fetches wallet balance directly from COMMTACT API.
 * This is the primary hook for real-time balance checks.
 * 
 * @param phone - User's phone number
 */
export function useCommtactWalletBalance(phone: string) {
  return useQuery({
    queryKey: [...COMMTACT_WALLET_BALANCE_KEY, phone],
    queryFn: async () => {
      const result = await commtactApi.getWalletBalance(phone);
      return result;
    },
    enabled: !!phone,
  });
}

/**
 * Mutation hook for wallet transactions via COMMTACT API.
 * Use positive amounts to add funds, negative to deduct.
 * 
 * @example
 * const mutation = useCommtactWalletTransaction();
 * mutation.mutate({ phone: "+1234567890", amount: 100, description: "Added funds" });
 */
export function useCommtactWalletTransaction() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (params: {
      phone: string;
      amount: number;
      description: string;
    }) => {
      return await commtactApi.walletTransaction({
        phone: params.phone,
        amount: params.amount,
        description: params.description,
        source: "REACH",
      });
    },
    onSuccess: (data, variables) => {
      // Invalidate COMMTACT wallet balance for this phone
      queryClient.invalidateQueries({ 
        queryKey: [...COMMTACT_WALLET_BALANCE_KEY, variables.phone] 
      });
      
      // Also invalidate local wallet queries for backwards compatibility
      queryClient.invalidateQueries({ queryKey: WALLET_BALANCE_KEY });
      queryClient.invalidateQueries({ queryKey: WALLET_TRANSACTIONS_KEY });
      
      console.log(`[CommtactWallet] Transaction successful for ${variables.phone}. New balance: ${data.newBalance}`);
    },
    onError: (error, variables) => {
      console.error(`[CommtactWallet] Transaction failed for ${variables.phone}:`, error);
    },
  });
}

// ============================================================================
// Local Wallet Hooks (Deprecated - Use COMMTACT hooks instead)
// ============================================================================

/**
 * @deprecated Use useCommtactWalletBalance instead for real-time balance from COMMTACT API.
 * This hook uses the local database which may not reflect the latest COMMTACT balance.
 */
export function useWalletBalance() {
  return useQuery({
    queryKey: WALLET_BALANCE_KEY,
    queryFn: () => getWalletBalance(),
  });
}

/**
 * @deprecated Use useCommtactWalletTransaction instead for COMMTACT API integration.
 * This hook only updates the local database.
 */
export function useAddFunds() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postAddFunds,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: WALLET_BALANCE_KEY });
      queryClient.invalidateQueries({ queryKey: WALLET_TRANSACTIONS_KEY });
    },
  });
}

/**
 * @deprecated Local transaction history. COMMTACT API does not provide transaction history yet.
 * Keep using this for now until COMMTACT implements transaction history endpoints.
 */
export function useWalletTransactions(page: number = 1, limit: number = 20) {
  return useQuery({
    queryKey: [...WALLET_TRANSACTIONS_KEY, page, limit],
    queryFn: () => getWalletTransactions({ page, limit }),
  });
}