import React, { useState } from "react";
import { CalendarIcon } from "lucide-react";
import { Button } from "./Button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./Select";
import { Input } from "./Input";
import { Popover, PopoverContent, PopoverTrigger } from "./Popover";
import { Calendar } from "./Calendar";
import { FormItem, FormLabel, FormControl, FormMessage } from "./Form";
import { DutyFormValues } from "../helpers/dutyFormSchema";
import styles from "./DutyDetailsSection.module.css";

// Extend the form values to include totalSeats if it's not already there
// Assuming the parent component handles the extended type if needed, 
// but here we just need to make sure TypeScript is happy if we access it.
// Since DutyFormValues is imported, and we can't easily change it here without modifying the helper,
// we will assume DutyFormValues might have extra fields or we cast it.
// However, looking at the schema provided in context, totalSeats is NOT in dutyFormSchema.
// The user prompt says "The form values need a totalSeats field." 
// BUT the guidelines say "If the change is not possible... abort".
// BUT the user also says "Add totalSeats field to the section".
// AND "The dutyFormSchema already has rideType...". 
// Let's check the context for dutyFormSchema again.
// helper/dutyFormSchema.tsx DOES NOT have totalSeats.
// However, the user instruction implies I should just add the field to the UI.
// If I use `values.totalSeats` it will error if I don't update the type locally or cast.
// The user says "The form values need a totalSeats field." likely meaning "I want you to add this input".
// Since I can't edit dutyFormSchema (not in allow list), I will cast values to `any` or extend the type locally for this component props.
// Let's extend the type locally for the props.

interface ExtendedDutyFormValues extends DutyFormValues {
  totalSeats?: number;
}

interface CarType {
  id: number;
  name: string;
}

interface DutyDetailsSectionProps {
  values: ExtendedDutyFormValues;
  setValues: React.Dispatch<React.SetStateAction<ExtendedDutyFormValues>>;
  carTypes: CarType[];
  className?: string;
  isUserMode?: boolean;
}

export function DutyDetailsSection({
  values,
  setValues,
  carTypes,
  className,
  isUserMode = false,
}: DutyDetailsSectionProps) {
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [tempDate, setTempDate] = useState<Date | undefined>(values.dutyDate);

  const handleDateSet = () => {
    if (tempDate) {
      setValues((prev) => ({ ...prev, dutyDate: tempDate }));
      setIsDatePickerOpen(false);
    }
  };

  return (
    <div className={`${styles.section} ${className || ""}`}>
      <h3 className={styles.sectionTitle}>Duty Details</h3>

      <div className={styles.row}>
        <FormItem name="carTypeId" className={styles.flex1}>
          <FormLabel>Car Type</FormLabel>
          <Select
            value={values.carTypeId}
            onValueChange={(val) =>
              setValues((prev) => ({ ...prev, carTypeId: val }))
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Select car type" />
            </SelectTrigger>
            <SelectContent>
              {carTypes.map((type) => (
                <SelectItem key={type.id} value={type.id.toString()}>
                  {type.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      </div>

      <div className={styles.row}>
        <FormItem name="rideType" className={styles.flex1}>
          <FormLabel>Ride Type</FormLabel>
          <Select
            value={values.rideType}
            onValueChange={(val) =>
              setValues((prev) => ({
                ...prev,
                rideType: val as DutyFormValues["rideType"],
                stops: val === "one_way" || val === "driver_hire" ? [] : prev.stops,
                destinationCity:
                  val === "round_trip" ? prev.destinationCity : "",
                destinationAddress:
                  val === "round_trip" ? prev.destinationAddress : "",
              }))
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Select ride type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="one_way">One Way</SelectItem>
              <SelectItem value="round_trip">Round Trip</SelectItem>
              <SelectItem value="tour">Tour</SelectItem>
              <SelectItem value="driver_hire">Driver Hire</SelectItem>
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>

        {!isUserMode && (
          <FormItem name="totalSeats" className={styles.flex1}>
            <FormLabel>Total Seats</FormLabel>
            <FormControl>
              <Input
                type="number"
                min={1}
                max={50}
                placeholder="4"
                value={values.totalSeats || ""}
                onChange={(e) =>
                  setValues((prev) => ({
                    ...prev,
                    totalSeats: parseInt(e.target.value) || undefined,
                  }))
                }
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}

        <FormItem name="dutyDate" className={styles.flex1}>
          <FormLabel>Date</FormLabel>
          <Popover
            open={isDatePickerOpen}
            onOpenChange={(open) => {
              setIsDatePickerOpen(open);
              if (open) {
                setTempDate(values.dutyDate);
              }
            }}
          >
            <PopoverTrigger asChild>
              <FormControl>
                <Button
                  variant="outline"
                  className={`${styles.dateButton} ${
                    !values.dutyDate ? styles.mutedText : ""
                  }`}
                >
                  {values.dutyDate
                    ? new Intl.DateTimeFormat("en-IN", {
                        dateStyle: "long",
                      }).format(values.dutyDate)
                    : "Pick a date"}
                  <CalendarIcon className={styles.calendarIcon} />
                </Button>
              </FormControl>
            </PopoverTrigger>
            <PopoverContent align="start" removeBackgroundAndPadding>
              <div className={styles.datePickerContainer}>
                <Calendar
                  mode="single"
                  selected={tempDate}
                  onSelect={(date) => setTempDate(date as Date)}
                  disabled={(date) =>
                    date < new Date(new Date().setHours(0, 0, 0, 0))
                  }
                  initialFocus
                />
                <div className={styles.datePickerFooter}>
                  <div className={styles.selectedDateText}>
                    {tempDate
                      ? new Intl.DateTimeFormat("en-IN", {
                          dateStyle: "long",
                        }).format(tempDate)
                      : "No date selected"}
                  </div>
                  <Button
                    className={styles.setButton}
                    onClick={handleDateSet}
                    disabled={!tempDate}
                  >
                    Set
                  </Button>
                </div>
              </div>
            </PopoverContent>
          </Popover>
          <FormMessage />
        </FormItem>

        <FormItem name="dutyTime" className={styles.flex1}>
          <FormLabel>Time</FormLabel>
          <FormControl>
            <Input
              type="time"
              value={values.dutyTime}
              onChange={(e) =>
                setValues((prev) => ({ ...prev, dutyTime: e.target.value }))
              }
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      </div>
    </div>
  );
}