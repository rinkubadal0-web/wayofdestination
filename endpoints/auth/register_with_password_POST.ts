// adapt this to the database schema and helpers if necessary
import { db } from "../../helpers/db";
import { schema } from "./register_with_password_POST.schema";
import { randomBytes } from "crypto";
import {
  setServerSession,
  SessionExpirationSeconds,
} from "../../helpers/getSetServerSession";
import { generatePasswordHash } from "../../helpers/generatePasswordHash";
import { User } from "../../helpers/User";
import { getUserByPhone, syncProfile } from "../../helpers/commtactApi";

export async function handle(request: Request) {
  try {
    const json = await request.json();
    const { email, password, displayName, phone, carNumber, carBrandName, carModelName, carTypeId } = schema.parse(json);

    // Check if email already exists
    const existingUser = await db
      .selectFrom("users")
      .select("id")
      .where("email", "=", email)
      .limit(1)
      .execute();

    if (existingUser.length > 0) {
      return Response.json(
        { message: "email already in use" },
        { status: 409 }
      );
    }

    // COMMTACT Integration: Check if user exists and is blocked
    let commtactUserId: number | null = null;
    if (phone) {
      try {
        const commtactUserResponse = await getUserByPhone(phone);
        if (commtactUserResponse.found && commtactUserResponse.user) {
          commtactUserId = commtactUserResponse.user.id;
          
          // If user is blocked in COMMTACT, prevent registration
          if (commtactUserResponse.user.isBlocked) {
            console.log(`[Register] Phone ${phone} blocked in COMMTACT`);
            return Response.json(
              { message: "Your account has been blocked" },
              { status: 403 }
            );
          }
        }
      } catch (error) {
        // Log warning but continue with registration if COMMTACT API fails
        console.error(`[Register] COMMTACT check failed for phone ${phone}:`, error);
      }
    }

    const passwordHash = await generatePasswordHash(password);

    // Create new user
    const newUser = await db.transaction().execute(async (trx) => {
      // Insert the user with driver role and pending approval status
      const [user] = await trx
        .insertInto("users")
        .values({
          email,
          displayName,
          phone,
          carNumber,
          carBrandName,
          carModelName,
          carTypeId,
          role: "driver", // Default role for new registrations
          approvalStatus: "pending", // Requires admin approval
          walletBalance: "0", // Start with zero balance
        })
        .returning([
          "id",
          "email",
          "displayName",
          "phone",
          "avatarUrl",
          "role",
          "approvalStatus",
          "walletBalance",
          "carNumber",
          "carBrandName",
          "carModelName",
          "carTypeId",
          "carPhotoUrl",
          "driverPhotoUrl",
          "createdAt",
        ])
        .execute();

      // Store the password hash in another table
      await trx
        .insertInto("userPasswords")
        .values({
          userId: user.id,
          passwordHash,
        })
        .execute();

      return user;
    });

    // COMMTACT Integration: Sync profile to COMMTACT
    if (phone) {
      try {
        const syncResponse = await syncProfile({
          phone,
          displayName,
          avatarUrl: newUser.avatarUrl || undefined,
        });

        if (syncResponse.success && syncResponse.user) {
          commtactUserId = syncResponse.user.id;
          console.log(`[Register] Synced profile to COMMTACT for ${email}, user ID: ${commtactUserId}`);
        }
      } catch (error) {
        // Log warning but don't fail registration if COMMTACT sync fails
        console.error(`[Register] COMMTACT sync failed for ${email}:`, error);
      }
    }

    // Create a new session
    const sessionId = randomBytes(32).toString("hex");
    const now = new Date();
    const expiresAt = new Date(now.getTime() + SessionExpirationSeconds * 1000);

    await db
      .insertInto("sessions")
      .values({
        id: sessionId,
        userId: newUser.id,
        createdAt: now,
        lastAccessed: now,
        expiresAt,
      })
      .execute();

    // Create response with user data
    const userData: User = {
      id: newUser.id,
      email: newUser.email,
      displayName: newUser.displayName,
      phone: newUser.phone,
      avatarUrl: newUser.avatarUrl,
      role: newUser.role,
      approvalStatus: newUser.approvalStatus,
      walletBalance: newUser.walletBalance,
      carNumber: newUser.carNumber,
      carBrandName: newUser.carBrandName,
      carModelName: newUser.carModelName,
      carTypeId: newUser.carTypeId,
      carPhotoUrl: newUser.carPhotoUrl,
      driverPhotoUrl: newUser.driverPhotoUrl,
      commtactUserId: commtactUserId,
    };

    const response = Response.json({
      user: userData,
    });

    // Set session cookie
    await setServerSession(response, {
      id: sessionId,
      createdAt: now.getTime(),
      lastAccessed: now.getTime(),
    });

    return response;
  } catch (error: unknown) {
    console.error("Registration error:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Registration failed";
    return Response.json({ message: errorMessage }, { status: 400 });
  }
}