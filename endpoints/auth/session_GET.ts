import {
  setServerSession,
  NotAuthenticatedError,
} from "../../helpers/getSetServerSession";
import { User } from "../../helpers/User";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { getUserStatus, getWalletBalance } from "../../helpers/commtactApi";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user, session } = await getServerUserSession(request);

    let walletBalance = user.walletBalance; // Default to local balance
    
    // COMMTACT Integration: Check if user is blocked and fetch wallet balance
    if (user.phone) {
      try {
        // Run COMMTACT calls in parallel with a timeout
        const commtactPromise = Promise.all([
          getUserStatus(user.phone!),
          getWalletBalance(user.phone!),
        ]);

        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("COMMTACT API timeout")), 3000)
        );

        const [userStatus, walletResponse] = await Promise.race([
          commtactPromise,
          timeoutPromise,
        ]);

        if (userStatus.isBlocked) {
          console.log(`[Session] User ${user.email} blocked in COMMTACT`);
          return new Response(
            superjson.stringify({ error: "Account blocked" }),
            {
              status: 401,
              headers: { "Content-Type": "application/json" },
            }
          );
        }

        if (walletResponse.found) {
          walletBalance = walletResponse.balance.toString();
          console.log(
            `[Session] Fetched COMMTACT wallet balance for ${user.email}: ${walletBalance}`
          );
        }
      } catch (error) {
        // Log warning but don't fail session check if COMMTACT API fails or times out
        console.error(
          `[Session] COMMTACT API error/timeout for user ${user.email}:`,
          error
        );
      }
    }

    // Create response with user data using superjson for numeric types (walletBalance)
    const responseBody = superjson.stringify({
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        role: user.role,
        phone: user.phone,
        approvalStatus: user.approvalStatus,
        walletBalance: walletBalance,
        carNumber: user.carNumber,
        carBrandName: user.carBrandName,
        carModelName: user.carModelName,
        carTypeId: user.carTypeId,
        carPhotoUrl: user.carPhotoUrl,
        driverPhotoUrl: user.driverPhotoUrl,
        commtactUserId: user.commtactUserId,
      } satisfies User,
    });

    const response = new Response(responseBody, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    // Update the session cookie with the new lastAccessed time
    await setServerSession(response, {
      id: session.id,
      createdAt: session.createdAt,
      lastAccessed: session.lastAccessed.getTime(),
    });

    return response;
  } catch (error) {
    if (error instanceof NotAuthenticatedError) {
      return new Response(superjson.stringify({ error: "Not authenticated" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }
    console.error("Session validation error:", error);
    return new Response(
      superjson.stringify({ error: "Session validation failed" }),
      {
        status: 400,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}