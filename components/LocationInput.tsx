import React, { useState, useRef, useEffect } from "react";
import { MapPin, Loader2, Map } from "lucide-react";
import { Input } from "./Input";
import { useMapboxAutocomplete, MapboxPlace } from "../helpers/useMapboxAutocomplete";
import styles from "./LocationInput.module.css";

interface LocationInputProps {
  value: string;
  onChange: (value: string) => void;
  onSelectPlace: (place: {
    placeName: string;
    city: string;
    address: string;
    center: [number, number];
  }) => void;
  onChooseOnMap?: () => void;
  placeholder?: string;
  className?: string;
}

export function LocationInput({
  value,
  onChange,
  onSelectPlace,
  onChooseOnMap,
  placeholder,
  className,
}: LocationInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const { suggestions, isLoading, error } = useMapboxAutocomplete(value);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsFocused(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleSelect = (place: MapboxPlace) => {
    onChange(place.placeName);
    onSelectPlace({
      placeName: place.placeName,
      city: place.city,
      address: place.placeName, // Using full placeName as address as requested
      center: place.center,
    });
    setIsFocused(false);
  };

  const hasMinLength = value.trim().length >= 2;
  const showDropdown = isFocused && (hasMinLength || !!onChooseOnMap);

  return (
    <div className={`${styles.container} ${className || ""}`} ref={containerRef}>
      <Input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setIsFocused(true)}
        placeholder={placeholder}
        className={styles.input}
        autoComplete="off"
      />

      {showDropdown && (
        <div className={styles.dropdown}>
          {hasMinLength && (
            isLoading ? (
              <div className={styles.messageState}>
                <Loader2 className={styles.spinner} size={18} />
                <span>Searching locations...</span>
              </div>
            ) : error ? (
              <div className={styles.messageState}>
                <span className={styles.errorText}>Failed to load suggestions</span>
              </div>
            ) : suggestions.length > 0 ? (
              <ul className={styles.list}>
                {suggestions.map((place) => (
                  <li
                    key={place.id}
                    className={styles.listItem}
                    onClick={() => handleSelect(place)}
                  >
                    <div className={styles.iconContainer}>
                      <MapPin className={styles.icon} size={18} />
                    </div>
                    <div className={styles.textDetails}>
                      <span className={styles.city}>{place.city}</span>
                      <span className={styles.address}>{place.address}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className={styles.messageState}>
                <span className={styles.emptyText}>No locations found</span>
              </div>
            )
          )}
          
          {onChooseOnMap && (
            <button
              type="button"
              className={styles.chooseOnMapButton}
              onClick={() => {
                setIsFocused(false);
                onChooseOnMap();
              }}
            >
              <Map className={styles.chooseOnMapIcon} size={18} />
              <span>Choose on map</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}