import { schema, OutputType } from "./update_POST.schema";
import { DriverProfile } from "../../../helpers/DriverProfile";
import { getServerUserSession } from "../../../helpers/getServerUserSession";
import { db } from "../../../helpers/db";
import { syncProfile } from "../../../helpers/commtactApi";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    // Validate carTypeId if provided
    if (input.carTypeId) {
      const carType = await db
        .selectFrom("carTypes")
        .select("id")
        .where("id", "=", input.carTypeId)
        .executeTakeFirst();

      if (!carType) {
        return new Response(
          superjson.stringify({ error: "Invalid car type selected" }),
          { status: 400 }
        );
      }
    }

    // Prepare update object, filtering out undefined values
    const updateData: any = {};
    if (input.displayName !== undefined) updateData.displayName = input.displayName;
    if (input.phone !== undefined) updateData.phone = input.phone;
    if (input.driverPhotoUrl !== undefined) updateData.driverPhotoUrl = input.driverPhotoUrl;
    if (input.carPhotoUrl !== undefined) updateData.carPhotoUrl = input.carPhotoUrl;
    if (input.carNumber !== undefined) updateData.carNumber = input.carNumber;
    if (input.carBrandName !== undefined) updateData.carBrandName = input.carBrandName;
    if (input.carModelName !== undefined) updateData.carModelName = input.carModelName;
    if (input.carTypeId !== undefined) updateData.carTypeId = input.carTypeId;

    // Reset approval status to pending whenever a driver updates their profile
    updateData.approvalStatus = "pending";

    if (Object.keys(updateData).length <= 1 && updateData.approvalStatus) {
      return new Response(
        superjson.stringify({ error: "No fields to update" }),
        { status: 400 }
      );
    }

    // Perform update and fetch updated record with car type name
    const updatedUser = await db
      .updateTable("users")
      .set(updateData)
      .where("id", "=", user.id)
      .returning([
        "id",
        "email",
        "displayName",
        "phone",
        "avatarUrl",
        "role",
        "approvalStatus",
        "walletBalance",
        "driverPhotoUrl",
        "carPhotoUrl",
        "carNumber",
        "carBrandName",
        "carModelName",
        "carTypeId",
      ])
      .executeTakeFirst();

    if (!updatedUser) {
      throw new Error("Failed to update user profile");
    }

    // Fetch car type name separately if needed (or we could do a separate select, but let's just fetch it if we have a carTypeId)
    let carTypeName: string | null = null;
    if (updatedUser.carTypeId) {
      const carType = await db
        .selectFrom("carTypes")
        .select("name")
        .where("id", "=", updatedUser.carTypeId)
        .executeTakeFirst();
      carTypeName = carType?.name ?? null;
    }

    const profile: DriverProfile = {
      ...updatedUser,
      carTypeName,
      commtactUserId: null, // Computed at runtime, not stored in DB
    };

    // Sync profile with COMMTACT if phone number exists
    if (updatedUser.phone) {
      try {
        await syncProfile({
          phone: updatedUser.phone,
          displayName: input.displayName !== undefined ? updatedUser.displayName : undefined,
          // avatarUrl is not in input schema for this endpoint, using driverPhotoUrl if available,
          // but typically avatarUrl refers to the user profile pic.
          // Since we don't accept avatarUrl in input, we won't sync it here.
        });
        console.log(`[DriverProfileUpdate] Successfully synced profile to COMMTACT for user ${user.id}`);
      } catch (error) {
        // Log warning but don't fail the request
        console.warn(
          `[DriverProfileUpdate] Failed to sync profile to COMMTACT for user ${user.id}:`,
          error instanceof Error ? error.message : error
        );
      }
    }

    return new Response(
      superjson.stringify({
        profile,
        message: "Profile updated successfully. Your account is now pending re-approval by an administrator.",
      } satisfies OutputType),
      {
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error updating driver profile:", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500 }
    );
  }
}