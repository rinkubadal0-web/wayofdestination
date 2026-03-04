import { schema, OutputType } from "./reject_POST.schema";
import { getServerUserSession } from "../../../helpers/getServerUserSession";
import { db } from "../../../helpers/db";
import { User } from "../../../helpers/User";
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

    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    // Note: In a real app, we might want to store the rejection reason in a separate table or log it.
    // For now, we just update the status.

    const updatedUser = await db
      .updateTable("users")
      .set({ approvalStatus: "rejected" })
      .where("id", "=", input.userId)
      .returningAll()
      .executeTakeFirst();

    if (!updatedUser) {
      return new Response(
        superjson.stringify({ error: "User not found" }),
        { status: 404 }
      );
    }

    const user: User = {
      id: updatedUser.id,
      email: updatedUser.email,
      displayName: updatedUser.displayName,
      avatarUrl: updatedUser.avatarUrl,
      phone: updatedUser.phone,
      role: updatedUser.role,
      approvalStatus: updatedUser.approvalStatus,
      walletBalance: updatedUser.walletBalance,
      carNumber: updatedUser.carNumber,
      carBrandName: updatedUser.carBrandName,
      carModelName: updatedUser.carModelName,
      carTypeId: updatedUser.carTypeId,
      carPhotoUrl: updatedUser.carPhotoUrl,
      driverPhotoUrl: updatedUser.driverPhotoUrl,
      commtactUserId: null,
    };

    return new Response(
      superjson.stringify({
        user,
        message: `User ${user.displayName} rejected successfully`,
      } satisfies OutputType),
      { status: 200 }
    );
  } catch (error) {
    console.error("Error rejecting user:", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500 }
    );
  }
}