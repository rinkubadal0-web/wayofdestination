import { z } from "zod";
import superjson from 'superjson';
import { Selectable } from "kysely";
import { Duties, Bids, DutyStops, CarTypes } from "../../helpers/schema";

export const schema = z.object({
  id: z.number()
});

export type InputType = z.infer<typeof schema>;

export type BidWithBidderDetails = Selectable<Bids> & {
  bidderPhone: string | null;
  bidderDriverPhotoUrl: string | null;
  bidderCarPhotoUrl: string | null;
  bidderCarNumber: string | null;
  bidderCarModelName: string | null;
  bidderCarBrandName: string | null;
  bidderCarTypeName: string | null;
};

export type OutputType = {
  id: number;
  carTypeId: number;
  rideType: "one_way" | "round_trip" | "tour" | "driver_hire";
  dutyDate: Date;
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
  posterId: number | null;
  assignedDriverId: number | null;
  assignedCabId: number | null;
  assignedOwnerDriverId: number | null;
  status: "open" | "accepted" | "on_way" | "completed" | "cancelled";
  createdAt: Date | null;
  carTypeName: string;
  posterDisplayName: string | null;
  posterEmail: string | null;
  posterPhone: string | null;
  estimatedDistance: string | null;
  pickLat: number | null;
  pickLng: number | null;
  dropLat: number | null;
  dropLng: number | null;
  assignedDriverName: string | null;
  assignedCabRegistration: string | null;
  assignedOwnerDriverName: string | null;
  assignedOwnerDriverPhone: string | null;
  totalSeats: number;
  bookedSeats: number;
  bids: BidWithBidderDetails[];
  stops: Selectable<DutyStops>[];
};

export const getDutyDetail = async (id: number, init?: RequestInit): Promise<OutputType> => {
  const result = await fetch(`/_api/duties/detail?id=${id}`, {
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