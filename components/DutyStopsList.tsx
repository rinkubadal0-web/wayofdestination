import React from "react";
import { X } from "lucide-react";
import { Button } from "./Button";
import { LocationInput } from "./LocationInput";
import { Textarea } from "./Textarea";
import { FormLabel } from "./Form";
import styles from "./DutyStopsList.module.css";

export interface DutyStop {
  stopOrder: number;
  city: string;
  address: string;
}

interface DutyStopsListProps {
  stops: DutyStop[];
  onChange: (stops: DutyStop[]) => void;
}

export const DutyStopsList: React.FC<DutyStopsListProps> = ({
  stops,
  onChange,
}) => {
  const removeStop = (index: number) => {
    const updated = stops.filter((_, i) => i !== index);
    // Reorder the stops
    const reordered = updated.map((stop, i) => ({
      ...stop,
      stopOrder: i + 1,
    }));
    onChange(reordered);
  };

  const updateStop = (index: number, field: "city" | "address", value: string) => {
    const updated = [...stops];
    updated[index] = { ...updated[index], [field]: value };
    onChange(updated);
  };

  if (stops.length === 0) {
    return null;
  }

  return (
    <div className={styles.stopsList}>
      {stops.map((stop, index) => (
        <div key={index} className={styles.stopItem}>
          <div className={styles.stopHeader}>
            <span className={styles.stopNumber}>Stop #{stop.stopOrder}</span>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              onClick={() => removeStop(index)}
              className={styles.removeButton}
            >
              <X size={14} />
            </Button>
          </div>
          <div className={styles.stopFields}>
            <div className={styles.cityField}>
              <FormLabel>City</FormLabel>
              <LocationInput
                placeholder="City name"
                value={stop.city}
                onChange={(val) => updateStop(index, "city", val)}
                onSelectPlace={(place) => {
                  const updated = [...stops];
                  updated[index] = { ...updated[index], city: place.city, address: place.placeName };
                  onChange(updated);
                }}
              />
            </div>
            <div className={styles.addressField}>
              <FormLabel>Address</FormLabel>
              <Textarea
                placeholder="Full address..."
                rows={2}
                value={stop.address}
                onChange={(e) => updateStop(index, "address", e.target.value)}
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};