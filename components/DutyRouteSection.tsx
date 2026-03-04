import React, { useState } from "react";
import {
  Plus,
  Loader2,
  AlertTriangle,
  Navigation,
  Clock,
  Map,
} from "lucide-react";
import { Button } from "./Button";
import { Textarea } from "./Textarea";
import { FormItem, FormLabel, FormControl, FormMessage } from "./Form";
import { LocationInput } from "./LocationInput";
import { DutyStopsList } from "./DutyStopsList";
import { MapPicker } from "./MapPicker";
import { DutyFormValues } from "../helpers/dutyFormSchema";
import styles from "./DutyRouteSection.module.css";

const MAX_STOPS = 10;

export interface RouteDistanceInfo {
  distance: number | null;
  duration: number | null;
  isLoading: boolean;
  error: string | null;
}

interface DutyRouteSectionProps {
  values: DutyFormValues;
  setValues: React.Dispatch<React.SetStateAction<DutyFormValues>>;
  distanceInfo: RouteDistanceInfo;
  className?: string;
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min drive`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}min drive` : `${h}h drive`;
}

function DistanceStatusBar({ info }: { info: RouteDistanceInfo }) {
  if (info.isLoading) {
    return (
      <div className={styles.distanceStatus}>
        <Loader2 size={16} className={styles.spinnerIcon} />
        <span>Calculating route...</span>
      </div>
    );
  }
  if (info.error) {
    return (
      <div className={`${styles.distanceStatus} ${styles.distanceError}`}>
        <AlertTriangle size={16} />
        <span>{info.error}</span>
      </div>
    );
  }
  if (info.distance !== null) {
    return (
      <div className={`${styles.distanceStatus} ${styles.distanceSuccess}`}>
        <Navigation size={14} />
        <span className={styles.distanceValue}>{info.distance} km</span>
        {info.duration !== null && (
          <>
            <span className={styles.separator}>·</span>
            <Clock size={14} />
            <span>~{formatDuration(info.duration)}</span>
          </>
        )}
      </div>
    );
  }
  return null;
}

export function DutyRouteSection({
  values,
  setValues,
  distanceInfo,
  className,
}: DutyRouteSectionProps) {
  const [mapPickerTarget, setMapPickerTarget] = useState<
    "pick" | "drop" | "destination" | null
  >(null);

  const rideType = values.rideType;
  const showDestination = rideType === "round_trip";
  const showStops = true;

  const addStop = () => {
    const stops = values.stops || [];
    if (stops.length >= MAX_STOPS) return;
    setValues((prev) => ({
      ...prev,
      stops: [...stops, { stopOrder: stops.length + 1, city: "", address: "" }],
    }));
  };

  const handleMapSelect = (location: {
    lat: number;
    lng: number;
    placeName: string;
    city: string;
    address: string;
  }) => {
    if (mapPickerTarget === "pick") {
      setValues((prev) => ({
        ...prev,
        pickCity: location.city,
        pickAddress: location.placeName,
      }));
    } else if (mapPickerTarget === "drop") {
      setValues((prev) => ({
        ...prev,
        dropCity: location.city,
        dropAddress: location.placeName,
      }));
    } else if (mapPickerTarget === "destination") {
      setValues((prev) => ({
        ...prev,
        destinationCity: location.city,
        destinationAddress: location.placeName,
      }));
    }
    setMapPickerTarget(null);
  };

  return (
    <div className={`${styles.section} ${className || ""}`}>
      <h3 className={styles.sectionTitle}>Route Information</h3>

      {/* Pick Up */}
      <div className={styles.locationGroup}>
        <div className={styles.locationHeader}>
          <h4 className={styles.subTitle}>Pick Up</h4>
          <button
            type="button"
            className={styles.mapButton}
            onClick={() => setMapPickerTarget("pick")}
          >
            <Map size={14} /> Choose on map
          </button>
        </div>
        <div className={styles.row}>
          <FormItem name="pickCity" className={styles.flex1}>
            <FormLabel>City</FormLabel>
            <LocationInput
              value={values.pickCity}
              onChange={(val) =>
                setValues((prev) => ({ ...prev, pickCity: val }))
              }
              onSelectPlace={(place) =>
                setValues((prev) => ({
                  ...prev,
                  pickCity: place.city,
                  pickAddress: place.placeName,
                }))
              }
              onChooseOnMap={() => setMapPickerTarget("pick")}
              placeholder="e.g. Mumbai"
            />
            <FormMessage />
          </FormItem>
          <FormItem name="pickAddress" className={styles.flex2}>
            <FormLabel>Address</FormLabel>
            <FormControl>
              <Textarea
                placeholder="Full address details..."
                rows={2}
                value={values.pickAddress}
                onChange={(e) =>
                  setValues((prev) => ({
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

      {/* Destination — round_trip only */}
      {showDestination && (
        <div className={styles.locationGroup}>
          <div className={styles.locationHeader}>
            <h4 className={styles.subTitle}>Destination (Turnaround Point)</h4>
            <button
              type="button"
              className={styles.mapButton}
              onClick={() => setMapPickerTarget("destination")}
            >
              <Map size={14} /> Choose on map
            </button>
          </div>
          <div className={styles.row}>
            <FormItem name="destinationCity" className={styles.flex1}>
              <FormLabel>City</FormLabel>
              <LocationInput
                value={values.destinationCity || ""}
                onChange={(val) =>
                  setValues((prev) => ({ ...prev, destinationCity: val }))
                }
                onSelectPlace={(place) =>
                  setValues((prev) => ({
                    ...prev,
                    destinationCity: place.city,
                    destinationAddress: place.placeName,
                  }))
                }
                onChooseOnMap={() => setMapPickerTarget("destination")}
                placeholder="e.g. Pune"
              />
              <FormMessage />
            </FormItem>
            <FormItem name="destinationAddress" className={styles.flex2}>
              <FormLabel>Address</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Full address details..."
                  rows={2}
                  value={values.destinationAddress || ""}
                  onChange={(e) =>
                    setValues((prev) => ({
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

      {/* Stops for tour and one_way — appear before drop */}
      {showStops && (rideType === "tour" || rideType === "one_way") && (
        <DutyStopsList
          stops={values.stops || []}
          onChange={(stops) => setValues((prev) => ({ ...prev, stops }))}
        />
      )}

      {/* Drop Off */}
      <div className={styles.locationGroup}>
        <div className={styles.locationHeader}>
          <h4 className={styles.subTitle}>Drop Off</h4>
          <button
            type="button"
            className={styles.mapButton}
            onClick={() => setMapPickerTarget("drop")}
          >
            <Map size={14} /> Choose on map
          </button>
        </div>
        <div className={styles.row}>
          <FormItem name="dropCity" className={styles.flex1}>
            <FormLabel>City</FormLabel>
            <LocationInput
              value={values.dropCity}
              onChange={(val) =>
                setValues((prev) => ({ ...prev, dropCity: val }))
              }
              onSelectPlace={(place) =>
                setValues((prev) => ({
                  ...prev,
                  dropCity: place.city,
                  dropAddress: place.placeName,
                }))
              }
              onChooseOnMap={() => setMapPickerTarget("drop")}
              placeholder="e.g. Delhi"
            />
            <FormMessage />
          </FormItem>
          <FormItem name="dropAddress" className={styles.flex2}>
            <FormLabel>Address</FormLabel>
            <FormControl>
              <Textarea
                placeholder="Full address details..."
                rows={2}
                value={values.dropAddress}
                onChange={(e) =>
                  setValues((prev) => ({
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

      {/* Auto-calculated distance / duration indicator */}
      <DistanceStatusBar info={distanceInfo} />

      {/* Stops for round_trip — appear after drop */}
      {showStops && rideType === "round_trip" && (
        <DutyStopsList
          stops={values.stops || []}
          onChange={(stops) => setValues((prev) => ({ ...prev, stops }))}
        />
      )}

      {showStops && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={addStop}
          disabled={(values.stops || []).length >= MAX_STOPS}
          className={styles.addStopButton}
        >
          <Plus size={14} />
          Add Stop{" "}
          {values.stops && values.stops.length > 0
            ? `(${values.stops.length}/${MAX_STOPS})`
            : ""}
        </Button>
      )}

      <MapPicker
        open={mapPickerTarget !== null}
        onClose={() => setMapPickerTarget(null)}
        onSelectLocation={handleMapSelect}
      />
    </div>
  );
}