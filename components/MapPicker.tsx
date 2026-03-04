import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import mapboxgl from "mapbox-gl";
import { MapPin, X } from "lucide-react";
import { Button } from "./Button";
import { Spinner } from "./Spinner";
import { MAPBOX_PUBLIC_TOKEN } from "../helpers/_publicConfigs";
import { useCallbackRef } from "../helpers/useCallbackRef";
import "mapbox-gl/dist/mapbox-gl.css";
import styles from "./MapPicker.module.css";

// Stable default center to avoid reference-equality re-renders
const DEFAULT_CENTER: [number, number] = [78.9629, 20.5937]; // Center of India

export interface MapPickerProps {
  open: boolean;
  onClose: () => void;
  onSelectLocation: (location: {
    lat: number;
    lng: number;
    placeName: string;
    city: string;
    address: string;
  }) => void;
  initialCenter?: [number, number]; // [lng, lat]
}

export const MapPicker: React.FC<MapPickerProps> = ({
  open,
  onClose,
  onSelectLocation,
  initialCenter,
}) => {
  const resolvedCenter = initialCenter ?? DEFAULT_CENTER;

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);

  const [isFetchingAddress, setIsFetchingAddress] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [address, setAddress] = useState<string>("");
  const [city, setCity] = useState<string>("");
  const [currentCenter, setCurrentCenter] = useState<{
    lng: number;
    lat: number;
  }>({
    lng: resolvedCenter[0],
    lat: resolvedCenter[1],
  });

  const fetchAddress = useCallbackRef(async (lng: number, lat: number) => {
    setIsFetchingAddress(true);
    try {
      const res = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?access_token=${MAPBOX_PUBLIC_TOKEN}&limit=1`
      );

      if (!res.ok) {
        throw new Error("Network response was not ok");
      }

      const data = await res.json();

      if (data.features && data.features.length > 0) {
        const feature = data.features[0];
        const fullAddress = feature.place_name;

        // Extract city from context or fallback to text
        let foundCity = feature.text;
        if (feature.context) {
          const placeContext = feature.context.find((c: { id: string; text: string }) =>
            c.id.startsWith("place")
          );
          if (placeContext) {
            foundCity = placeContext.text;
          }
        }

        setAddress(fullAddress);
        setCity(foundCity);
      } else {
        setAddress("Location not found");
        setCity("Unknown");
      }
    } catch (error) {
      console.error("Reverse geocoding failed:", error);
      setAddress("Error fetching location");
      setCity("Unknown");
    } finally {
      setIsFetchingAddress(false);
    }
  });

  // Only re-run when open state or the actual coordinate values change (not array reference)
  useEffect(() => {
    if (!open) return;

    mapboxgl.accessToken = MAPBOX_PUBLIC_TOKEN;

    const map = new mapboxgl.Map({
      container: mapContainerRef.current!,
      style: "mapbox://styles/mapbox/dark-v11",
      center: resolvedCenter,
      zoom: 13,
    });

    mapRef.current = map;

    // Initial address fetch for the starting center
    fetchAddress(resolvedCenter[0], resolvedCenter[1]);

    // Point 5: After map loads, try to get GPS location if no initialCenter was passed
    if (!initialCenter) {
      map.on("load", () => {
        if (!navigator.geolocation) return;
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { longitude, latitude } = position.coords;
            console.log("GPS location obtained:", longitude, latitude);
            map.flyTo({ center: [longitude, latitude], zoom: 15 });
          },
          (err) => {
            console.warn("GPS unavailable or denied:", err.message);
          },
          { timeout: 8000, maximumAge: 60000 }
        );
      });
    }

    const onMoveStart = () => {
      setIsDragging(true);
      setIsFetchingAddress(true);
    };

    const onMoveEnd = () => {
      setIsDragging(false);
      const center = map.getCenter();
      setCurrentCenter({ lng: center.lng, lat: center.lat });
      fetchAddress(center.lng, center.lat);
    };

    map.on("movestart", onMoveStart);
    map.on("moveend", onMoveEnd);

    return () => {
      map.off("movestart", onMoveStart);
      map.off("moveend", onMoveEnd);
      map.remove();
      mapRef.current = null;
      setIsDragging(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, resolvedCenter[0], resolvedCenter[1]]);

  const handleConfirm = () => {
    if (!address || isFetchingAddress) return;
    onSelectLocation({
      lat: currentCenter.lat,
      lng: currentCenter.lng,
      placeName: address,
      city: city,
      address: address,
    });
    onClose();
  };

  if (!open) return null;

  return createPortal(
    <div className={styles.overlay} role="dialog" aria-modal="true">
      <div className={styles.topBar}>
        <Button
          variant="secondary"
          size="icon-md"
          onClick={onClose}
          aria-label="Close Map Picker"
        >
          <X size={20} />
        </Button>
      </div>

      <div className={styles.mapContainer} ref={mapContainerRef}>
        <div className={`${styles.centerPin} ${isDragging ? styles.centerPinDragging : ""}`}>
          <MapPin size={40} color="#ef4444" fill="rgba(255,255,255,0.9)" strokeWidth={1.5} />
        </div>
      </div>

      <div className={styles.bottomCard}>
        <div className={styles.addressContainer}>
          <span className={styles.addressLabel}>Selected Location</span>
          {isFetchingAddress ? (
            <div className={styles.loadingWrapper}>
              <Spinner size="sm" />
              <span>Identifying location...</span>
            </div>
          ) : (
            <span className={styles.addressText} title={address}>
              {address || "Move the map to select a location"}
            </span>
          )}
        </div>
        <Button
          size="lg"
          onClick={handleConfirm}
          disabled={
            isFetchingAddress ||
            !address ||
            address === "Location not found"
          }
        >
          Confirm Location
        </Button>
      </div>
    </div>,
    document.body
  );
};