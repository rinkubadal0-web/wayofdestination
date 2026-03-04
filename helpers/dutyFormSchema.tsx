import { z } from "zod";
import { RideTypeArrayValues } from "./schema";

export const dutyFormSchema = z
  .object({
    carTypeId: z.string().min(1, "Car type is required"),
    rideType: z.enum(RideTypeArrayValues),
    dutyDate: z.date({ required_error: "Date is required" }),
    dutyTime: z.string().min(1, "Time is required"),
    pickCity: z.string().min(1, "Pick up city is required"),
    pickAddress: z.string().min(5, "Full pick up address is required"),
    dropCity: z.string().min(1, "Drop off city is required"),
    dropAddress: z.string().min(5, "Full drop off address is required"),
    destinationCity: z.string().optional(),
    destinationAddress: z.string().optional(),
    estimatedDistance: z.number().positive().optional(),
    // Optional so user mode can skip — validated manually in submit handler
    totalAmount: z.coerce.number().positive("Amount must be positive").optional(),
    driverEarn: z.coerce.number().positive("Driver earn must be positive").optional(),
    totalSeats: z.coerce.number().int().min(1).max(50).optional(),
    stops: z
      .array(
        z.object({
          stopOrder: z.number().int().positive(),
          city: z.string().min(1),
          address: z.string().min(1),
        })
      )
      .max(10)
      .optional(),
  })
  .refine(
    (data) => {
      if (data.rideType === "round_trip") {
        return !!(data.destinationCity && data.destinationAddress);
      }
      return true;
    },
    {
      message: "Destination city and address are required for round trip rides",
      path: ["destinationCity"],
    }
  );

export type DutyFormValues = z.infer<typeof dutyFormSchema>;