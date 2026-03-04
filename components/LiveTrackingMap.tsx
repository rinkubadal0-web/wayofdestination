import React, { useState, useEffect } from "react";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { useDriverLocation } from "../helpers/useDriverLocation";
import { useDriverLocationTracker } from "../helpers/useDriverLocationTracker";
import { MAPBOX_PUBLIC_TOKEN } from "../helpers/_publicConfigs";
import { Navigation, Radio, MapPin, AlertCircle } from "lucide-react";
import styles from "./LiveTrackingMap.module.css";

interface LiveTrackingMapProps {
  dutyId: number;
  dutyStatus: string;
  pickLat: number | null;
  pickLng: number | null;
  dropLat: number | null;
  dropLng: number | null;
  pickCity: string;
  dropCity: string;
  isDriver: boolean;
  isOwner: boolean;
  className?: string;
}

export const LiveTrackingMap: React.FC<LiveTrackingMapProps> = ({
  dutyId,
  dutyStatus,
  pickLat,
  pickLng,
  dropLat,
  dropLng,
  pickCity,
  dropCity,
  isDriver,
  isOwner,
  className,
}) => {
  // Only show tracking if duty is accepted or on_way
  if (dutyStatus !== "accepted" && dutyStatus !== "on_way") {
    return null;
  }

  // State for driver's broadcast toggle
  const [isSharingEnabled, setIsSharingEnabled] = useState(false);

  // User/Owner hook for fetching location
  const {
    data: driverLocationData,
    isLoading: isFetchingLocation,
    isError: isLocationError,
  } = useDriverLocation(dutyId, !isDriver);

  // Driver hook for broadcasting location
  const {
    isTracking,
    lastPosition: driverSelfPosition,
    error: trackingError,
  } = useDriverLocationTracker(dutyId, isDriver && isSharingEnabled);

  // Derive the active driver coordinates based on role
  const driverLat = isDriver
    ? driverSelfPosition?.lat
    : driverLocationData?.latitude;
  const driverLng = isDriver
    ? driverSelfPosition?.lng
    : driverLocationData?.longitude;
  const speed = isDriver ? null : driverLocationData?.speed; // Tracker hook doesn't expose speed locally
  const updatedAt = isDriver ? new Date() : driverLocationData?.updatedAt;

  // Calculate "Seconds Ago" for the UI
  const [secondsAgo, setSecondsAgo] = useState<number | null>(null);

  useEffect(() => {
    if (!updatedAt) {
      setSecondsAgo(null);
      return;
    }

    const updateTimer = () => {
      const diff = Math.floor(
        (Date.now() - new Date(updatedAt).getTime()) / 1000,
      );
      setSecondsAgo(diff >= 0 ? diff : 0);
    };

    updateTimer(); // Initial call
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [updatedAt]);

  // Build the Mapbox Static Image URL
  let mapUrl = "";
  const markers: string[] = [];

  if (pickLat && pickLng) {
    markers.push(`pin-l+22c55e(${pickLng},${pickLat})`); // Green for pickup
  }
  if (dropLat && dropLng) {
    markers.push(`pin-l+ef4444(${dropLng},${dropLat})`); // Red for dropoff
  }
  if (driverLat && driverLng) {
    markers.push(`pin-l+3b82f6(${driverLng},${driverLat})`); // Blue for driver
  }

  if (markers.length > 0) {
    const overlays = markers.join(",");
    // Use auto-fit to encompass all markers with padding
    mapUrl = `https://api.mapbox.com/styles/v1/mapbox/dark-v11/static/${overlays}/auto/600x240@2x?access_token=${MAPBOX_PUBLIC_TOKEN}&padding=40`;
  }

  const speedKmH = speed ? Math.round(speed * 3.6) : 0;

  // For non-drivers (clients), we only show the full map if status is 'on_way'.
  // If status is 'accepted', we show a waiting message.
  // Drivers always see the full interface to enable pre-ride sharing setup if they want.
  const showWaitingMessage = !isDriver && dutyStatus === "accepted";

  return (
    <div className={`${styles.card} ${className || ""}`}>
      <div className={styles.header}>
        <div className={styles.headerTitle}>
          <Radio className={styles.icon} size={18} />
          <span>Live Tracking</span>
        </div>
        <Badge variant="success" className={styles.liveBadge}>
          <span className={styles.pulseDot}></span>
          LIVE
        </Badge>
      </div>

      {showWaitingMessage ? (
        <div className={styles.waitingContainer}>
          <div className={styles.waitingMessage}>
            <MapPin size={24} className={styles.icon} />
            <span>
              Live tracking will be available once the driver presses 'On Way'
            </span>
          </div>
        </div>
      ) : (
        <>
          {isDriver && (
            <div className={styles.driverControls}>
              <div className={styles.controlHeader}>
                <div className={styles.controlInfo}>
                  <span className={styles.controlLabel}>
                    Share Live Location
                  </span>
                  <span className={styles.controlSubtext}>
                    {isTracking
                      ? "Broadcasting your GPS to the client"
                      : "Enable tracking during the ride"}
                  </span>
                </div>
                <Button
                  variant={isTracking ? "outline" : "primary"}
                  onClick={() => setIsSharingEnabled(!isSharingEnabled)}
                  size="sm"
                >
                  {isTracking ? "Stop Sharing" : "Start Sharing"}
                </Button>
              </div>

              {trackingError && (
                <div className={styles.errorMessage}>
                  <AlertCircle size={14} />
                  {trackingError}
                </div>
              )}

              {isTracking && driverSelfPosition && (
                <div className={styles.coordinateReadout}>
                  <MapPin size={12} className={styles.accentText} />
                  <span>
                    {driverSelfPosition.lat.toFixed(5)},{" "}
                    {driverSelfPosition.lng.toFixed(5)}
                  </span>
                </div>
              )}
            </div>
          )}

          <div className={styles.mapContainer}>
            {mapUrl ? (
              <img
                src={mapUrl}
                alt="Live tracking map"
                className={styles.mapImage}
                loading="lazy"
              />
            ) : (
              <div className={styles.mapPlaceholder}>
                {isFetchingLocation ? (
                  <span className={styles.loadingText}>
                    Locating route points...
                  </span>
                ) : (
                  <span className={styles.loadingText}>Map unavailable</span>
                )}
              </div>
            )}
          </div>

          <div className={styles.statusBar}>
            <div className={styles.statusPrimary}>
              {driverLat && driverLng ? (
                <>
                  <span className={styles.pulseDot}></span>
                  <span>
                    {isDriver
                      ? "📍 Sharing your location"
                      : "Driver is on the way"}
                  </span>
                </>
              ) : (
                <span className={styles.mutedText}>
                  {isDriver
                    ? "Start sharing to show on map"
                    : "Waiting for driver location..."}
                </span>
              )}
            </div>

            {driverLat && driverLng && (
              <div className={styles.statusMetrics}>
                {!isDriver && speedKmH > 0 && (
                  <div className={styles.metric}>
                    <Navigation size={12} className={styles.accentText} />
                    <span>{speedKmH} km/h</span>
                  </div>
                )}
                <div className={styles.metric}>
                  {secondsAgo !== null ? (
                    <span>
                      Updated{" "}
                      {secondsAgo === 0 ? "just now" : `${secondsAgo}s ago`}
                    </span>
                  ) : (
                    <span>Fetching...</span>
                  )}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};