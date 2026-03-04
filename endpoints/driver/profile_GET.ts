import { schema, OutputType } from "./profile_GET.schema";
import { DriverProfile } from "../../helpers/DriverProfile";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { db } from "../../helpers/db";
import { getUserByPhone } from "../../helpers/commtactApi";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    // Authenticate user
    const { user } = await getServerUserSession(request);

    // Fetch additional driver details that might not be in the session user object
    // or might have been updated since session creation.
    // We also join with car_types to get the car type name.
    const driverDetails = await db
      .selectFrom("users")
      .leftJoin("carTypes", "users.carTypeId", "carTypes.id")
      .select([
        "users.id",
        "users.email",
        "users.displayName",
        "users.phone",
        "users.avatarUrl",
        "users.role",
        "users.approvalStatus",
        "users.walletBalance",
        "users.driverPhotoUrl",
        "users.carPhotoUrl",
        "users.carNumber",
        "users.carBrandName",
        "users.carModelName",
        "users.carTypeId",
        "carTypes.name as carTypeName",
      ])
      .where("users.id", "=", user.id)
      .executeTakeFirst();

    if (!driverDetails) {
      return new Response(superjson.stringify({ error: "User not found" }), {
        status: 404,
      });
    }

    // Fetch commtact user ID if phone number exists.
    // This is a runtime field from external API and not stored in our DB.
    let commtactUserId: number | null = null;
    if (driverDetails.phone) {
      try {
        const commtactResponse = await getUserByPhone(driverDetails.phone);
        if (commtactResponse.found && commtactResponse.user) {
          commtactUserId = commtactResponse.user.id;
        }
      } catch (error) {
        // Log error but don't fail the whole request if integration fails
        console.error("Failed to fetch commtact user info:", error);
      }
    }

    const profile: DriverProfile = {
      id: driverDetails.id,
      email: driverDetails.email,
      displayName: driverDetails.displayName,
      phone: driverDetails.phone,
      avatarUrl: driverDetails.avatarUrl,
      role: driverDetails.role,
      approvalStatus: driverDetails.approvalStatus,
      walletBalance: driverDetails.walletBalance,
      driverPhotoUrl: driverDetails.driverPhotoUrl,
      carPhotoUrl: driverDetails.carPhotoUrl,
      carNumber: driverDetails.carNumber,
      carBrandName: driverDetails.carBrandName,
      carModelName: driverDetails.carModelName,
      carTypeId: driverDetails.carTypeId,
      carTypeName: driverDetails.carTypeName,
      commtactUserId: commtactUserId,
    };

    return new Response(
      superjson.stringify({ profile } satisfies OutputType),
      {
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error fetching driver profile:", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500 }
    );
  }
}