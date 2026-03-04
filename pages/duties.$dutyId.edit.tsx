import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, CalendarIcon, Plus, AlertTriangle } from "lucide-react";
import { useAuth } from "../helpers/useAuth";
import { WalletBalanceDisplay } from "../components/WalletBalanceDisplay";
import { DutyStopsList, DutyStop } from "../components/DutyStopsList";
import {
  Form,
  FormControl,
  FormItem,
  FormLabel,
  FormMessage,
  useForm,
} from "../components/Form";
import { Input } from "../components/Input";
import { Button } from "../components/Button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/Select";
import { Textarea } from "../components/Textarea";
import { Popover, PopoverContent, PopoverTrigger } from "../components/Popover";
import { Calendar } from "../components/Calendar";
import { Skeleton } from "../components/Skeleton";
import { useCarTypesList } from "../helpers/useCarTypesList";
import { useUpdateDuty } from "../helpers/useUpdateDuty";
import { useDutyDetail } from "../helpers/useDutyDetail";
import { RideTypeArrayValues } from "../helpers/schema";
// Using built-in Intl for date formatting
import styles from "./duties.$dutyId.edit.module.css";

// Schema definition matching the API input
const formSchema = z.object({
  carTypeId: z.string().min(1, "Car type is required"), // Form uses string for select, convert to number later
  rideType: z.enum(RideTypeArrayValues),
  dutyDate: z.date({ required_error: "Date is required" }),
  dutyTime: z.string().min(1, "Time is required"),
  pickCity: z.string().min(1, "Pick up city is required"),
  pickAddress: z.string().min(5, "Full pick up address is required"),
  dropCity: z.string().min(1, "Drop off city is required"),
  dropAddress: z.string().min(5, "Full drop off address is required"),
  destinationCity: z.string().optional(),
  destinationAddress: z.string().optional(),
  totalAmount: z.coerce.number().positive("Amount must be positive"),
  driverEarn: z.coerce.number().positive("Driver earn must be positive"),
  stops: z.array(z.object({
    stopOrder: z.number().int().positive(),
    city: z.string().min(1),
    address: z.string().min(1),
  })).max(10).optional(),
}).refine(
  (data) => {
    // If rideType is round_trip, destination fields must be provided
    if (data.rideType === 'round_trip') {
      return !!(data.destinationCity && data.destinationAddress);
    }
    return true;
  },
  {
    message: "Destination city and address are required for round trip rides",
    path: ["destinationCity"],
  }
);

type FormValues = z.infer<typeof formSchema>;

// Separate form component to handle default values cleanly
const EditDutyForm = ({ 
  duty, 
  carTypes, 
  dutyId 
}: { 
  duty: any, 
  carTypes: any[], 
  dutyId: number 
}) => {
  const navigate = useNavigate();
  const { mutate: updateDuty, isPending } = useUpdateDuty();

  const form = useForm({
    defaultValues: {
      carTypeId: duty.carTypeId.toString(),
      rideType: duty.rideType,
      dutyDate: new Date(duty.dutyDate),
      dutyTime: duty.dutyTime,
      pickCity: duty.pickCity,
      pickAddress: duty.pickAddress,
      dropCity: duty.dropCity,
      dropAddress: duty.dropAddress,
      destinationCity: duty.destinationCity || "",
      destinationAddress: duty.destinationAddress || "",
      totalAmount: parseFloat(duty.totalAmount),
      driverEarn: parseFloat(duty.driverEarn),
      stops: duty.stops || [],
    },
    schema: formSchema,
  });

  const rideType = form.values.rideType;
  const showDestination = rideType === 'round_trip';
  const showStops = true;
  const maxStops = 10;

  // Calculate commission for display
  const totalAmount = form.values.totalAmount;
  const driverEarn = form.values.driverEarn;
  const commission =
    totalAmount && driverEarn ? totalAmount - driverEarn : 0;

  const addStop = () => {
    const stops = form.values.stops || [];
    if (stops.length >= maxStops) return;
    const newStop: DutyStop = {
      stopOrder: stops.length + 1,
      city: "",
      address: "",
    };
    form.setValues((prev) => ({
      ...prev,
      stops: [...stops, newStop],
    }));
  };

  const onSubmit = (values: FormValues) => {
    // Filter out empty stops
    const validStops = values.stops?.filter(
      (stop) => stop.city.trim() && stop.address.trim()
    );

    updateDuty(
      {
        ...values,
        dutyId,
        carTypeId: parseInt(values.carTypeId),
        destinationCity: values.destinationCity || undefined,
        destinationAddress: values.destinationAddress || undefined,
        stops: validStops && validStops.length > 0 ? validStops : undefined,
      },
      {
        onSuccess: () => {
          toast.success("Duty updated successfully!");
          navigate(`/duties/${dutyId}`);
        },
        onError: (error) => {
          toast.error(`Failed to update duty: ${error.message}`);
        },
      }
    );
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className={styles.form}>
        {/* Personal & Vehicle Info */}
        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>Duty Details</h3>
          <div className={styles.row}>
            <FormItem name="carTypeId" className={styles.flex1}>
              <FormLabel>Car Type</FormLabel>
              <Select
                value={form.values.carTypeId}
                onValueChange={(val) =>
                  form.setValues((prev) => ({ ...prev, carTypeId: val }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select car type" />
                </SelectTrigger>
                <SelectContent>
                  {carTypes?.map((type) => (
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
                value={form.values.rideType}
                onValueChange={(val: any) =>
                  form.setValues((prev) => ({ 
                    ...prev, 
                    rideType: val,
                    // Clear destination when switching away from round_trip
                    destinationCity: val === 'round_trip' ? prev.destinationCity : '',
                    destinationAddress: val === 'round_trip' ? prev.destinationAddress : '',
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

            <FormItem name="dutyDate" className={styles.flex1}>
              <FormLabel>Date</FormLabel>
              <Popover>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant="outline"
                      className={`${styles.dateButton} ${
                        !form.values.dutyDate ? styles.mutedText : ""
                      }`}
                    >
                      {form.values.dutyDate ? (
                                                new Intl.DateTimeFormat('en-IN', { dateStyle: 'long' }).format(form.values.dutyDate)
                      ) : (
                        <span>Pick a date</span>
                      )}
                      <CalendarIcon className={styles.calendarIcon} />
                    </Button>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent
                  className={styles.calendarPopover}
                  align="start"
                  removeBackgroundAndPadding
                >
                  <Calendar
                    mode="single"
                    selected={form.values.dutyDate}
                    onSelect={(date) =>
                      form.setValues((prev) => ({
                        ...prev,
                        dutyDate: date as Date,
                      }))
                    }
                    disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              <FormMessage />
            </FormItem>

            <FormItem name="dutyTime" className={styles.flex1}>
              <FormLabel>Time</FormLabel>
              <FormControl>
                <Input
                  type="time"
                  value={form.values.dutyTime}
                  onChange={(e) =>
                    form.setValues((prev) => ({
                      ...prev,
                      dutyTime: e.target.value,
                    }))
                  }
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          </div>
        </div>

        {/* Route Info */}
        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>Route Information</h3>
          
          {/* Pick Up */}
          <div className={styles.locationGroup}>
            <h4 className={styles.subTitle}>Pick Up</h4>
            <div className={styles.row}>
              <FormItem name="pickCity" className={styles.flex1}>
                <FormLabel>City</FormLabel>
                <FormControl>
                  <Input
                    placeholder="e.g. New York"
                    value={form.values.pickCity}
                    onChange={(e) =>
                      form.setValues((prev) => ({
                        ...prev,
                        pickCity: e.target.value,
                      }))
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
              <FormItem name="pickAddress" className={styles.flex2}>
                <FormLabel>Address</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Full address details..."
                    rows={2}
                    value={form.values.pickAddress}
                    onChange={(e) =>
                      form.setValues((prev) => ({
                        ...prev,
                        pickAddress: e.target.value,
                      }))
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            </div>
          </div>

          {/* Destination (only for round_trip) */}
          {showDestination && (
            <div className={styles.locationGroup}>
              <h4 className={styles.subTitle}>Destination (Turnaround Point)</h4>
              <div className={styles.row}>
                <FormItem name="destinationCity" className={styles.flex1}>
                  <FormLabel>City</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g. Philadelphia"
                      value={form.values.destinationCity}
                      onChange={(e) =>
                        form.setValues((prev) => ({
                          ...prev,
                          destinationCity: e.target.value,
                        }))
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
                <FormItem name="destinationAddress" className={styles.flex2}>
                  <FormLabel>Address</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Full address details..."
                      rows={2}
                      value={form.values.destinationAddress}
                      onChange={(e) =>
                        form.setValues((prev) => ({
                          ...prev,
                          destinationAddress: e.target.value,
                        }))
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              </div>
            </div>
          )}

          {/* Stops (for tour, one_way and driver_hire: before drop, for round_trip: after drop) */}
          {showStops && (rideType === 'tour' || rideType === 'one_way' || rideType === 'driver_hire') && (
            <DutyStopsList
              stops={form.values.stops || []}
              onChange={(stops) =>
                form.setValues((prev) => ({ ...prev, stops }))
              }
            />
          )}

          {/* Drop Off */}
          <div className={styles.locationGroup}>
            <h4 className={styles.subTitle}>Drop Off</h4>
            <div className={styles.row}>
              <FormItem name="dropCity" className={styles.flex1}>
                <FormLabel>City</FormLabel>
                <FormControl>
                  <Input
                    placeholder="e.g. Boston"
                    value={form.values.dropCity}
                    onChange={(e) =>
                      form.setValues((prev) => ({
                        ...prev,
                        dropCity: e.target.value,
                      }))
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
              <FormItem name="dropAddress" className={styles.flex2}>
                <FormLabel>Address</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Full address details..."
                    rows={2}
                    value={form.values.dropAddress}
                    onChange={(e) =>
                      form.setValues((prev) => ({
                        ...prev,
                        dropAddress: e.target.value,
                      }))
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            </div>
          </div>

          {/* Stops (for round_trip: after drop) */}
          {showStops && rideType === 'round_trip' && (
            <DutyStopsList
              stops={form.values.stops || []}
              onChange={(stops) =>
                form.setValues((prev) => ({ ...prev, stops }))
              }
            />
          )}

          {/* Add Stop Button */}
          {showStops && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={addStop}
              disabled={(form.values.stops || []).length >= maxStops}
              className={styles.addStopButton}
            >
              <Plus size={14} />
              Add Stop {form.values.stops && form.values.stops.length > 0 ? `(${form.values.stops.length}/${maxStops})` : ''}
            </Button>
          )}
        </div>

        {/* Financials */}
        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>Financials</h3>
          <div className={styles.row}>
            <FormItem name="totalAmount" className={styles.flex1}>
              <FormLabel>Total Collection</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  placeholder="0.00"
                  value={form.values.totalAmount || ""}
                  onChange={(e) =>
                    form.setValues((prev) => ({
                      ...prev,
                      totalAmount: parseFloat(e.target.value),
                    }))
                  }
                />
              </FormControl>
              <FormMessage />
            </FormItem>

            <FormItem name="driverEarn" className={styles.flex1}>
              <FormLabel>Driver Earn</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  placeholder="0.00"
                  value={form.values.driverEarn || ""}
                  onChange={(e) =>
                    form.setValues((prev) => ({
                      ...prev,
                      driverEarn: parseFloat(e.target.value),
                    }))
                  }
                />
              </FormControl>
              <FormMessage />
            </FormItem>

            <div className={styles.flex1}>
              <div className={styles.commissionBox}>
                <span className={styles.commissionLabel}>Commission</span>
                <span className={`${styles.commissionValue} ${commission < 0 ? styles.negative : ''}`}>
                  {commission.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.actions}>
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate(`/duties/${dutyId}`)}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default function EditDutyPage() {
  const navigate = useNavigate();
  const { dutyId } = useParams<{ dutyId: string }>();
  const parsedDutyId = parseInt(dutyId || "0");
  
  const { authState } = useAuth();
  const { data: carTypes, isLoading: isLoadingCarTypes } = useCarTypesList();
  const { data: duty, isLoading: isLoadingDuty, error: dutyError } = useDutyDetail(parsedDutyId);

  const user = authState.type === "authenticated" ? authState.user : null;
  const isLoading = isLoadingCarTypes || isLoadingDuty;

  // Loading State
  if (isLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.topBar}>
          <WalletBalanceDisplay />
        </div>
        <div className={styles.header}>
          <Skeleton style={{ width: "100px", height: "2rem", marginBottom: "1rem" }} />
          <Skeleton style={{ width: "300px", height: "3rem" }} />
        </div>
        <div className={styles.loadingContainer}>
          <Skeleton style={{ height: "200px", width: "100%" }} />
          <Skeleton style={{ height: "300px", width: "100%" }} />
          <Skeleton style={{ height: "150px", width: "100%" }} />
        </div>
      </div>
    );
  }

  // Error State: Duty not found
  if (dutyError || !duty) {
    return (
      <div className={styles.container}>
        <div className={styles.errorContainer}>
          <AlertTriangle size={48} className={styles.errorTitle} />
          <h2 className={styles.errorTitle}>Duty Not Found</h2>
          <p className={styles.errorMessage}>
            The duty you are trying to edit does not exist or could not be loaded.
          </p>
          <Button onClick={() => navigate("/")}>Go Home</Button>
        </div>
      </div>
    );
  }

  // Authorization Check
  const isPoster = user && duty.posterId === user.id;
  const isOpen = duty.status === "open";

  if (!isPoster || !isOpen) {
    return (
      <div className={styles.container}>
        <div className={styles.errorContainer}>
          <AlertTriangle size={48} className={styles.errorTitle} />
          <h2 className={styles.errorTitle}>Unauthorized</h2>
          <p className={styles.errorMessage}>
            {!isPoster 
              ? "You are not authorized to edit this duty." 
              : "This duty cannot be edited because it is no longer open."}
          </p>
          <Button onClick={() => navigate(`/duties/${parsedDutyId}`)}>
            View Duty Details
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.topBar}>
        <WalletBalanceDisplay />
      </div>

      <div className={styles.header}>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(`/duties/${parsedDutyId}`)}
          className={styles.backButton}
        >
          <ArrowLeft size={16} /> Back to Duty
        </Button>
        <h1 className={styles.title}>Edit Duty #{parsedDutyId}</h1>
      </div>

      <div className={styles.formCard}>
        <EditDutyForm 
          duty={duty} 
          carTypes={carTypes || []} 
          dutyId={parsedDutyId} 
        />
      </div>
    </div>
  );
}