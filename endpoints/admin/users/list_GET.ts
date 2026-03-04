import { schema, OutputType } from "./list_GET.schema";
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

    const url = new URL(request.url);
    const queryParams = Object.fromEntries(url.searchParams.entries());
    
    // Manually parse numbers since URLSearchParams are strings
    const rawInput = {
      ...queryParams,
      page: queryParams.page ? parseInt(queryParams.page) : 1,
      pageSize: queryParams.pageSize ? parseInt(queryParams.pageSize) : 20,
    };

    const input = schema.parse(rawInput);

    let query = db.selectFrom("users");

    if (input.role) {
      query = query.where("role", "=", input.role);
    }

    if (input.approvalStatus) {
      query = query.where("approvalStatus", "=", input.approvalStatus);
    }

    if (input.search) {
      const searchLower = `%${input.search.toLowerCase()}%`;
      query = query.where((eb) =>
        eb.or([
          eb("displayName", "ilike", searchLower),
          eb("email", "ilike", searchLower),
          eb("phone", "ilike", searchLower),
        ])
      );
    }

    // Get total count for pagination
    const countResult = await query
      .select((eb) => eb.fn.count<string>("id").as("count"))
      .executeTakeFirstOrThrow();
    
    const total = parseInt(countResult.count);

    // Get paginated results
    const users = await query
      .selectAll()
      .orderBy("createdAt", "desc")
      .limit(input.pageSize)
      .offset((input.page - 1) * input.pageSize)
      .execute();

    const mappedUsers: User[] = users.map((u) => ({
      id: u.id,
      email: u.email,
      displayName: u.displayName,
      avatarUrl: u.avatarUrl,
      phone: u.phone,
      role: u.role,
      approvalStatus: u.approvalStatus,
      walletBalance: u.walletBalance,
      carNumber: u.carNumber,
      carBrandName: u.carBrandName,
      carModelName: u.carModelName,
      carTypeId: u.carTypeId,
      carPhotoUrl: u.carPhotoUrl,
      driverPhotoUrl: u.driverPhotoUrl,
      commtactUserId: null,
    }));

    const output: OutputType = {
      users: mappedUsers,
      total,
      page: input.page,
      pageSize: input.pageSize,
      totalPages: Math.ceil(total / input.pageSize),
    };

    return new Response(superjson.stringify(output), { status: 200 });
  } catch (error) {
    console.error("Error fetching users list:", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500 }
    );
  }
}