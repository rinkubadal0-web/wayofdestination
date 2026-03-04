import { schema, OutputType } from "./profile_GET.schema";
import { getServerUserSession } from "../../../helpers/getServerUserSession";
import { db } from "../../../helpers/db";
import { DriverProfile } from "../../../helpers/DriverProfile";
import { getUserByPhone } from "../../../helpers/commtactApi";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user: currentUser } = await getServerUserSession(request);

    if (currentUser.role !== "admin") {
      return new Response(
        superjson.stringify({ error: "Unauthorized: Admin access required" }),
        { status: 403 }
      );
    }

    const url = new URL(request.url);
    const queryParams = Object.fromEntries(url.searchParams.entries());
    
    // Parse userId from query params
    const rawInput = {
      userId: queryParams.userId ? parseInt(queryParams.userId) : undefined,
    };

    const input = schema.parse(rawInput);

    const userDetails = await db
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
      .where("users.id", "=", input.userId)
      .executeTakeFirst();

    if (!userDetails) {
      return new Response(superjson.stringify({ error: "User not found" }), {
        status: 404,
      });
    }

    let commtactUserId: number | null = null;
    if (userDetails.phone) {
      try {
        const commtactUser = await getUserByPhone(userDetails.phone);
        if (commtactUser.found && commtactUser.user) {
          commtactUserId = commtactUser.user.id;
        }
      } catch (error) {
        console.error("Failed to fetch commtact user:", error);
      }
    }

    const profile: DriverProfile = {
      id: userDetails.id,
      email: userDetails.email,
      displayName: userDetails.displayName,
      phone: userDetails.phone,
      avatarUrl: userDetails.avatarUrl,
      role: userDetails.role,
      approvalStatus: userDetails.approvalStatus,
      walletBalance: userDetails.walletBalance,
      driverPhotoUrl: userDetails.driverPhotoUrl,
      carPhotoUrl: userDetails.carPhotoUrl,
      carNumber: userDetails.carNumber,
      carBrandName: userDetails.carBrandName,
      carModelName: userDetails.carModelName,
      carTypeId: userDetails.carTypeId,
      carTypeName: userDetails.carTypeName,
      commtactUserId,
    };

    return new Response(
      superjson.stringify({ profile } satisfies OutputType),
      {
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error fetching user profile:", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500 }
    );
  }
}