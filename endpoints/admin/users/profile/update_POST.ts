import { schema, OutputType } from "./update_POST.schema";
import { getServerUserSession } from "../../../../helpers/getServerUserSession";
import { db } from "../../../../helpers/db";
import { DriverProfile } from "../../../../helpers/DriverProfile";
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

    // Prepare update object
    const updateData: any = {};
    if (input.displayName !== undefined) updateData.displayName = input.displayName;
    if (input.phone !== undefined) updateData.phone = input.phone;
    if (input.email !== undefined) updateData.email = input.email;
    if (input.role !== undefined) updateData.role = input.role;
    if (input.approvalStatus !== undefined) updateData.approvalStatus = input.approvalStatus;
    
    // Handle photos (base64 strings)
    if (input.avatarUrl !== undefined) updateData.avatarUrl = input.avatarUrl;
    if (input.driverPhotoUrl !== undefined) updateData.driverPhotoUrl = input.driverPhotoUrl;
    if (input.carPhotoUrl !== undefined) updateData.carPhotoUrl = input.carPhotoUrl;

    // Handle vehicle details
    if (input.carNumber !== undefined) updateData.carNumber = input.carNumber;
    if (input.carBrandName !== undefined) updateData.carBrandName = input.carBrandName;
    if (input.carModelName !== undefined) updateData.carModelName = input.carModelName;
    if (input.carTypeId !== undefined) updateData.carTypeId = input.carTypeId;

    if (Object.keys(updateData).length === 0) {
      return new Response(
        superjson.stringify({ error: "No fields to update" }),
        { status: 400 }
      );
    }

    // Perform update
    const updatedUser = await db
      .updateTable("users")
      .set(updateData)
      .where("id", "=", input.userId)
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
      return new Response(
        superjson.stringify({ error: "User not found or update failed" }),
        { status: 404 }
      );
    }

    // Fetch car type name separately if needed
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
      commtactUserId: null,
    };

    return new Response(
      superjson.stringify({
        profile,
        message: "User profile updated successfully.",
      } satisfies OutputType),
      {
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error updating user profile:", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500 }
    );
  }
}