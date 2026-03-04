import { z } from "zod";

// No input parameters required for this public endpoint
export const schema = z.object({});

export type InputType = z.infer<typeof schema>;

// Define the shape of a single duty in the response
export type OutstationDuty = {
  id: number;
  rideType: string;
  carTypeName: string;
  dutyDate: string;
  dutyTime: string;
  pickCity: string;
  pickAddress: string;
  dropCity: string;
  dropAddress: string;
  destinationCity: string | null;
  destinationAddress: string | null;
  totalAmount: string;
  driverEarn: string;
  commission: string;
  posterName: string;
  stopsCount: number;
  createdAt: string | null;
  detailUrl: string;
};

export type OutputType = {
  baseUrl: string;
  duties: OutstationDuty[];
};

// Client helper - using standard fetch and JSON.parse, NOT superjson
// This is useful if we want to test this endpoint from our own frontend, 
// but primarily this endpoint is for 3rd party usage.
export const getOutstationDuties = async (init?: RequestInit): Promise<OutputType> => {
  const result = await fetch(`/_api/duties/outstation`, {
    method: "GET",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  
  if (!result.ok) {
    const errorText = await result.text();
    try {
        const errorJson = JSON.parse(errorText);
        throw new Error(errorJson.error || "Unknown error");
    } catch (e) {
        throw new Error(errorText || "Unknown error");
    }
  }
  
  return await result.json();
};