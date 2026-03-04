import { schema, OutputType } from "./list_GET.schema";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { db } from "../../helpers/db";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);

    if (user.role !== "admin" && user.role !== "owner") {
      return new Response(
        superjson.stringify({ error: "Unauthorized: Only admins and owners can list cabs" }),
        { status: 403 }
      );
    }

    let query = db
      .selectFrom("cabs")
      .innerJoin("carTypes", "cabs.carTypeId", "carTypes.id")
      .leftJoin("driverAssignments", (join) =>
        join
          .onRef("cabs.id", "=", "driverAssignments.cabId")
          .on("driverAssignments.isActive", "=", true)
      )
      .leftJoin("users", "driverAssignments.driverId", "users.id")
      .select([
        "cabs.id",
        "cabs.carTypeId",
        "cabs.registrationNumber",
        "cabs.modelName",
        "cabs.color",
        "cabs.isActive",
        "cabs.ownerId",
        "cabs.createdAt",
        "carTypes.name as carTypeName",
        "users.id as driverId",
        "users.displayName as driverName",
        "users.phone as driverPhone",
      ]);

    // If not admin, only show own cabs
    if (user.role !== "admin") {
      query = query.where("cabs.ownerId", "=", user.id);
    }

    const results = await query.execute();

    const cabs = results.map((row) => ({
      id: row.id,
      carTypeId: row.carTypeId,
      registrationNumber: row.registrationNumber,
      modelName: row.modelName,
      color: row.color,
      isActive: row.isActive,
      ownerId: row.ownerId,
      createdAt: row.createdAt,
      carTypeName: row.carTypeName,
      assignedDriver: row.driverId
        ? {
            id: row.driverId,
            displayName: row.driverName!,
            phone: row.driverPhone,
          }
        : null,
    }));

    return new Response(
      superjson.stringify({ cabs } satisfies OutputType)
    );
  } catch (error) {
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 400 }
    );
  }
}