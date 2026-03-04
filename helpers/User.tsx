// If you need to udpate this type, make sure to also update
// components/ProtectedRoute
// endpoints/auth/login_with_password_POST
// endpoints/auth/register_with_password_POST
// endpoints/auth/session_GET
// helpers/getServerUserSession
// together with this in one toolcall.

import { ApprovalStatus, UserRole } from "./schema";

export interface User {
  id: number;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  phone: string | null;
  role: UserRole;
  approvalStatus: ApprovalStatus;
  walletBalance: string; // Numeric type from database
  carNumber: string | null;
  carBrandName: string | null;
  carModelName: string | null;
  carTypeId: number | null;
  carPhotoUrl: string | null;
  driverPhotoUrl: string | null;
  commtactUserId: number | null; // COMMTACT user ID for API calls
}