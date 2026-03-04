import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { Form, useForm } from "../components/Form";
import { Button } from "../components/Button";
import { WalletBalanceDisplay } from "../components/WalletBalanceDisplay";
import { RouteDistanceCard } from "../components/RouteDistanceCard";
import { DutyDetailsSection } from "../components/DutyDetailsSection";
import { DutyRouteSection } from "../components/DutyRouteSection";
import { DutyFinancialsSection } from "../components/DutyFinancialsSection";
import { FormItem, FormLabel, FormControl, FormMessage, FormDescription } from "../components/Form";
import { Input } from "../components/Input";
import { useAppMode } from "../helpers/useAppMode";
import { useCarTypesList } from "../helpers/useCarTypesList";
import { useCreateDuty } from "../helpers/useCreateDuty";
import { usePublicSettings } from "../helpers/usePublicSettings";
import { useMapboxDistance } from "../helpers/useMapboxDistance";
import { dutyFormSchema, DutyFormValues } from "../helpers/dutyFormSchema";
import styles from "./duties.new.module.css";

export default function NewDutyPage() {
  const navigate = useNavigate();
  const { isUserMode } = useAppMode();
  const { data: carTypes } = useCarTypesList();
  const { data: publicSettings } = usePublicSettings();
  const { mutate: createDuty, isPending } = useCreateDuty();

  const hasUserEditedFare = React.useRef(false);

  const form = useForm({
    defaultValues: {
      carTypeId: "",
      rideType: "one_way" as DutyFormValues["rideType"],
      dutyTime: "",
      pickCity: "",
      pickAddress: "",
      dropCity: "",
      dropAddress: "",
      destinationCity: "",
      destinationAddress: "",
      estimatedDistance: undefined as number | undefined,
      totalAmount: undefined as number | undefined,
      driverEarn: undefined as number | undefined,
      totalSeats: undefined as number | undefined,
      stops: [] as Array<{ stopOrder: number; city: string; address: string }>,
    },
    schema: dutyFormSchema,
  });

  const {
    distance,
    duration,
    isLoading: isDistanceLoading,
    error: distanceError,
    pickCoords,
    dropCoords,
  } = useMapboxDistance(form.values.pickCity, form.values.dropCity);

  const perKmRate = publicSettings?.perKmRate;
  const estimatedFare =
    distance && perKmRate ? Math.round(distance * perKmRate) : null;

  // Sync Mapbox-calculated distance into form so it's available on submit
  const { setValues } = form;
  useEffect(() => {
    setValues((prev) => {
      const next = {
        ...prev,
        estimatedDistance: distance ?? undefined,
      };

      // In user mode, auto-fill the totalAmount with estimatedFare if user hasn't touched it
      if (isUserMode && estimatedFare !== null && !hasUserEditedFare.current) {
        next.totalAmount = estimatedFare;
      }
      return next;
    });
  }, [distance, setValues, isUserMode, estimatedFare]);

  const handleSubmit = (values: DutyFormValues) => {
    const validStops = values.stops?.filter(
      (s) => s.city.trim() && s.address.trim()
    );

    let totalAmount: number | undefined;
    let driverEarn: number | undefined;

    if (isUserMode) {
      if (!values.totalAmount) {
        form.setFieldError("totalAmount", "Please enter your offered fare");
        return;
      }
      totalAmount = values.totalAmount;
      driverEarn = totalAmount; // no commission for user bookings
    } else {
      // Driver mode: manually validate required financial fields
      let hasErrors = false;
      if (!values.totalAmount) {
        form.setFieldError("totalAmount", "Total collection is required");
        hasErrors = true;
      }
      if (!values.driverEarn) {
        form.setFieldError("driverEarn", "Driver earn is required");
        hasErrors = true;
      }
      if (hasErrors) return;
      totalAmount = values.totalAmount;
      driverEarn = values.driverEarn;
    }

    // Safety narrow — both guaranteed to be set after the branches above
    if (!totalAmount || !driverEarn) return;

    createDuty(
      {
        carTypeId: parseInt(values.carTypeId),
        rideType: values.rideType,
        dutyDate: values.dutyDate,
        dutyTime: values.dutyTime,
        pickCity: values.pickCity,
        pickAddress: values.pickAddress,
        pickLat: pickCoords ? pickCoords[1] : undefined,
        pickLng: pickCoords ? pickCoords[0] : undefined,
        dropCity: values.dropCity,
        dropAddress: values.dropAddress,
        dropLat: dropCoords ? dropCoords[1] : undefined,
        dropLng: dropCoords ? dropCoords[0] : undefined,
        destinationCity: values.destinationCity || undefined,
        destinationAddress: values.destinationAddress || undefined,
        estimatedDistance: values.estimatedDistance || undefined,
        totalSeats: values.totalSeats || undefined,
        totalAmount,
        driverEarn,
        stops: validStops?.length ? validStops : undefined,
      },
      {
        onSuccess: () => {
          toast.success("Duty posted successfully!");
          navigate("/");
        },
        onError: (error) => {
          toast.error(`Failed to post duty: ${error.message}`);
        },
      }
    );
  };

  return (
    <div className={styles.container}>
      <div className={styles.topBar}>
        <WalletBalanceDisplay />
      </div>

      <div className={styles.header}>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/")}
          className={styles.backButton}
        >
          <ArrowLeft size={16} /> Back
        </Button>
        <h1 className={styles.title}>
          {isUserMode ? "Book a Ride" : "Post New Duty"}
        </h1>
      </div>

      <div className={styles.formCard}>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className={styles.form}
          >
            <DutyDetailsSection
              values={form.values}
              setValues={form.setValues}
              carTypes={carTypes || []}
              isUserMode={isUserMode}
            />

            <DutyRouteSection
              values={form.values}
              setValues={form.setValues}
              distanceInfo={{
                distance,
                duration,
                isLoading: isDistanceLoading,
                error: distanceError,
              }}
            />

            {/* Route Preview — shown once both cities are set */}
            {form.values.pickCity && form.values.dropCity && (
              <div className={styles.section}>
                <h3 className={styles.sectionTitle}>Route Preview</h3>
                <RouteDistanceCard
                  pickCity={form.values.pickCity}
                  pickAddress={form.values.pickAddress}
                  dropCity={form.values.dropCity}
                  dropAddress={form.values.dropAddress}
                  destinationCity={form.values.destinationCity}
                  destinationAddress={form.values.destinationAddress}
                  stops={form.values.stops}
                  estimatedDistance={distance ?? form.values.estimatedDistance}
                  perKmRate={perKmRate}
                  rideType={form.values.rideType}
                  totalAmount={form.values.totalAmount}
                />
              </div>
            )}

            {/* User Mode: Custom Fare Input */}
            {isUserMode && (
              <div className={styles.section}>
                <h3 className={styles.sectionTitle}>Your Offer</h3>
                <div className={styles.fareInputWrapper}>
                  {estimatedFare !== null ? (
                    <p className={styles.estimatedFareText}>
                      Estimated fare based on distance:{" "}
                      <strong>₹{estimatedFare}</strong>
                    </p>
                  ) : isDistanceLoading ? (
                    <p className={styles.estimatedFareText}>
                      Calculating estimated fare...
                    </p>
                  ) : null}

                  <FormItem name="totalAmount">
                    <FormLabel>Your Fare (₹)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="Enter amount"
                        value={form.values.totalAmount ?? ""}
                        onChange={(e) => {
                          hasUserEditedFare.current = true;
                          form.setValues((prev) => ({
                            ...prev,
                            totalAmount: e.target.value
                              ? parseFloat(e.target.value)
                              : undefined,
                          }));
                        }}
                      />
                    </FormControl>
                    <FormDescription>
                      Enter any amount you'd like to offer. Drivers can accept
                      or counter-bid.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                </div>
              </div>
            )}

            {/* Financials — driver mode only */}
            {!isUserMode && (
              <DutyFinancialsSection
                values={form.values}
                setValues={form.setValues}
              />
            )}

            <div className={styles.actions}>
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate("/")}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isPending || (isUserMode && isDistanceLoading)}
              >
                {isUserMode
                  ? isPending
                    ? "Booking..."
                    : "Book Ride"
                  : isPending
                  ? "Posting..."
                  : "Post Duty"}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}