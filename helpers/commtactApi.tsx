import superjson from "superjson";

const BASE_URL = "https://reached.in";

// --- Types ---

export type CommtactUser = {
  id: number;
  displayName: string;
  phoneNumber: string;
  avatarUrl?: string | null;
  licenseNumber?: string | null;
  companyName?: string | null;
  isBlocked: boolean;
  isApproved: boolean;
  rating?: {
    average: number;
    total: number;
  };
};

export type GetUserByPhoneResponse = {
  found: boolean;
  user?: CommtactUser;
};

export type SyncProfileRequest = {
  phone: string;
  displayName?: string;
  avatarUrl?: string;
  licenseNumber?: string;
  companyName?: string;
};

export type SyncProfileResponse = {
  success: boolean;
  user?: CommtactUser;
};

export type GetWalletBalanceResponse = {
  balance: number;
  found: boolean;
};

export type WalletTransactionRequest = {
  phone: string;
  amount: number;
  description: string;
  source: "REACH";
};

export type WalletTransactionResponse = {
  success: boolean;
  newBalance: number;
};

export type GetUserStatusResponse = {
  isBlocked: boolean;
  isApproved: boolean;
  hasActiveSubscription: boolean;
  subscriptionEndDate?: Date | null;
};

export type RatingItem = {
  id: number;
  rating: number;
  review?: string | null;
  createdAt: Date;
  raterName: string;
};

export type GetUserRatingsResponse = {
  averageRating: number;
  totalRatings: number;
  ratings: RatingItem[];
};

// --- Helper for fetching and parsing ---

async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const url = `${BASE_URL}${endpoint}`;
  
  const headers = {
    "Content-Type": "application/json",
    ...(options?.headers || {}),
  };

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const text = await response.text();

  try {
    return superjson.parse<T>(text);
  } catch (error) {
    console.error(`[CommtactAPI] Failed to parse response from ${endpoint}:`, error);
    // If parsing fails, we might want to throw with the raw text or status
    throw new Error(`Commtact API Error (${response.status}): ${text.substring(0, 100)}...`);
  }
}

// --- API Functions ---

/**
 * Get user details by phone number.
 * GET /_api/integration/user-by-phone
 */
export const getUserByPhone = async (phone: string): Promise<GetUserByPhoneResponse> => {
  const params = new URLSearchParams({ phone });
  return request<GetUserByPhoneResponse>(`/_api/integration/user-by-phone?${params.toString()}`, {
    method: "GET",
  });
};

/**
 * Sync user profile data.
 * POST /_api/integration/profile-sync
 */
export const syncProfile = async (data: SyncProfileRequest): Promise<SyncProfileResponse> => {
  return request<SyncProfileResponse>(`/_api/integration/profile-sync`, {
    method: "POST",
    body: JSON.stringify(data),
  });
};

/**
 * Get wallet balance for a user.
 * GET /_api/wallet/public-balance
 */
export const getWalletBalance = async (phone: string): Promise<GetWalletBalanceResponse> => {
  const params = new URLSearchParams({ phone });
  return request<GetWalletBalanceResponse>(`/_api/wallet/public-balance?${params.toString()}`, {
    method: "GET",
  });
};

/**
 * Perform a wallet transaction.
 * POST /_api/integration/wallet-transaction
 */
export const walletTransaction = async (data: WalletTransactionRequest): Promise<WalletTransactionResponse> => {
  return request<WalletTransactionResponse>(`/_api/integration/wallet-transaction`, {
    method: "POST",
    body: JSON.stringify(data),
  });
};

/**
 * Get user status (blocked, approved, subscription).
 * GET /_api/integration/user-status
 */
export const getUserStatus = async (phone: string): Promise<GetUserStatusResponse> => {
  const params = new URLSearchParams({ phone });
  return request<GetUserStatusResponse>(`/_api/integration/user-status?${params.toString()}`, {
    method: "GET",
  });
};

/**
 * Get user ratings.
 * GET /_api/ratings/user
 */
export const getUserRatings = async (userId: number): Promise<GetUserRatingsResponse> => {
  const params = new URLSearchParams({ userId: userId.toString() });
  return request<GetUserRatingsResponse>(`/_api/ratings/user?${params.toString()}`, {
    method: "GET",
  });
};