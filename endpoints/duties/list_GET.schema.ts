import { z } from "zod";
import superjson from 'superjson';
import { DutyStatusArrayValues } from "../../helpers/schema";

export const schema = z.object({
  status: z.enum(DutyStatusArrayValues).optional().default('open'),
  forUserId: z.number().optional(),
  postedByUserId: z.number().optional(),
  dutyType: z.enum(["local", "outstation"]).optional(),
  searchCity: z.string().optional(),
  driverLat: z.number().optional(),
  driverLng: z.number().optional(),
  rangeKm: z.number().optional(),
  outstationRangeKm: z.number().optional(),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = {
  id: number;
  carTypeId: number;
  rideType: "one_way" | "round_trip" | "tour" | "driver_hire";
  dutyDate: Date;
  dutyTime: string;
  pickCity: string;
  pickAddress: string;
  pickLat: number | null;
  pickLng: number | null;
  dropCity: string;
  dropAddress: string;
  dropLat: number | null;
  dropLng: number | null;
  destinationCity: string | null;
  destinationAddress: string | null;
  totalAmount: string;
  driverEarn: string;
  commission: string;
  posterName: string;
  posterId: number | null;
  assignedDriverId: number | null;
  assignedCabId: number | null;
  status: "open" | "accepted" | "on_way" | "completed" | "cancelled";
  createdAt: Date | null;
  carTypeName: string;
  posterDisplayName: string;
  stopsCount: number;
  estimatedDistance: string | null;
  totalSeats: number;
  bookedSeats: number;
}[];

export const getDutiesList = async (input: InputType, init?: RequestInit): Promise<OutputType> => {
  const params = new URLSearchParams();
  if (input.status) {
    params.append('status', input.status);
  }
  if (input.forUserId !== undefined) {
    params.append('forUserId', input.forUserId.toString());
  }
  if (input.postedByUserId !== undefined) {
    params.append('postedByUserId', input.postedByUserId.toString());
  }
  if (input.dutyType !== undefined) {
    params.append('dutyType', input.dutyType);
  }
  if (input.searchCity !== undefined) {
    params.append('searchCity', input.searchCity);
  }
  if (input.driverLat !== undefined) {
    params.append('driverLat', input.driverLat.toString());
  }
  if (input.driverLng !== undefined) {
    params.append('driverLng', input.driverLng.toString());
  }
  if (input.rangeKm !== undefined) {
    params.append('rangeKm', input.rangeKm.toString());
  }
  if (input.outstationRangeKm !== undefined) {
    params.append('outstationRangeKm', input.outstationRangeKm.toString());
  }

  const result = await fetch(`/_api/duties/list?${params.toString()}`, {
    method: "GET",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!result.ok) {
    const errorObject = superjson.parse<{ error: string }>(await result.text());
    throw new Error(errorObject.error);
  }
  return superjson.parse<OutputType>(await result.text());
};