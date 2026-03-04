import { db } from "../../helpers/db";
import { sql } from "kysely";
import { OutputType } from "./outstation_GET.schema";

export async function handle(request: Request) {
  try {
    // Query for open duties
    const duties = await db
      .selectFrom('duties')
      .innerJoin('carTypes', 'duties.carTypeId', 'carTypes.id')
      .select([
        'duties.id',
        'duties.rideType',
        'duties.dutyDate',
        'duties.dutyTime',
        'duties.pickCity',
        'duties.pickAddress',
        'duties.dropCity',
        'duties.dropAddress',
        'duties.destinationCity',
        'duties.destinationAddress',
        'duties.totalAmount',
        'duties.driverEarn',
        'duties.commission',
        'duties.posterName',
        'duties.createdAt',
        'carTypes.name as carTypeName',
        sql<number>`(SELECT COUNT(*) FROM duty_stops WHERE duty_id = duties.id)`.as('stopsCount')
      ])
      .where('duties.status', '=', 'open')
      .orderBy('duties.dutyDate', 'asc')
      .orderBy('duties.dutyTime', 'asc')
      .execute();

    const baseUrl = "https://reachtaxibooking.floot.app";

    // Format the response to match requirements and standard JSON types
    const formattedDuties = duties.map(duty => ({
      id: duty.id,
      rideType: duty.rideType,
      carTypeName: duty.carTypeName,
      // Format date as YYYY-MM-DD for consistency
      dutyDate: duty.dutyDate instanceof Date ? duty.dutyDate.toISOString().split('T')[0] : String(duty.dutyDate),
      dutyTime: duty.dutyTime,
      pickCity: duty.pickCity,
      pickAddress: duty.pickAddress,
      dropCity: duty.dropCity,
      dropAddress: duty.dropAddress,
      destinationCity: duty.destinationCity,
      destinationAddress: duty.destinationAddress,
      // Ensure amounts are strings to preserve precision
      totalAmount: String(duty.totalAmount),
      driverEarn: String(duty.driverEarn),
      commission: String(duty.commission),
      posterName: duty.posterName,
      stopsCount: Number(duty.stopsCount),
      createdAt: duty.createdAt instanceof Date ? duty.createdAt.toISOString() : String(duty.createdAt),
      detailUrl: `/duties/${duty.id}`
    }));

    const responseData: OutputType = {
      baseUrl,
      duties: formattedDuties
    };

    // Return standard JSON as requested, with CORS headers for public access
    return new Response(JSON.stringify(responseData), {
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*", // Allow any origin for public API
        "Access-Control-Allow-Methods": "GET, OPTIONS"
      }
    });
  } catch (error) {
    console.error("Error in outstation_GET:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), 
      { 
        status: 500, 
        headers: { 
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*"
        } 
      }
    );
  }
}