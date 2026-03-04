import { User } from "./User";

/**
 * DriverProfile extends the base User type with specific fields required for drivers.
 * This includes driver-specific photos and vehicle information.
 * This type is shared across endpoints and components to ensure consistency.
 */
export type DriverProfile = User & {
  driverPhotoUrl: string | null;
  carPhotoUrl: string | null;
  carNumber: string | null;
  carBrandName: string | null;
  carModelName: string | null;
  carTypeId: number | null;
  carTypeName: string | null; // This is typically joined from the car_types table in the backend
};