import React from "react";
import { Navigation, Inbox, Timer } from "lucide-react";
import { useDutiesList } from "../helpers/useDutiesList";
import { usePublicSettings } from "../helpers/usePublicSettings";
import { DutyCard } from "./DutyCard";
import { Skeleton } from "./Skeleton";
import styles from "./DriverAvailableDuties.module.css";

interface DriverAvailableDutiesProps {
  dutyTypeTab: "local" | "outstation";
  selectedRange: number | null;
  outstationRangeKm?: number;
  driverLat: number | null;
  driverLng: number | null;
  debouncedCitySearch: string;
  className?: string;
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng/2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export const DriverAvailableDuties: React.FC<DriverAvailableDutiesProps> = ({
  dutyTypeTab,
  selectedRange,
  outstationRangeKm,
  driverLat,
  driverLng,
  debouncedCitySearch,
  className,
}) => {
  // Local duties poll faster (5s) to keep in sync with backend timer logic
  const refetchInterval = dutyTypeTab === "local" ? 5000 : 10000;

  // City search overrides outstation range filter
  const hasCitySearch = dutyTypeTab === "outstation" && debouncedCitySearch.trim().length > 0;

  const { data: duties, isLoading: dutiesLoading } = useDutiesList(
    {
      status: "open",
      dutyType: dutyTypeTab,
      // Local: use selectedRange (capped at 60 on backend)
      rangeKm: dutyTypeTab === "local" ? (selectedRange ?? undefined) : undefined,
      // Outstation: use outstationRangeKm only when no city search active
      outstationRangeKm: !hasCitySearch ? outstationRangeKm : undefined,
      driverLat: driverLat ?? undefined,
      driverLng: driverLng ?? undefined,
      searchCity: dutyTypeTab === "outstation" ? (debouncedCitySearch || undefined) : undefined,
    },
    { refetchInterval }
  );

  const { data: publicSettings, isLoading: settingsLoading } = usePublicSettings();

  const isLoading = dutiesLoading;

  if (isLoading) {
    return (
      <div className={styles.listContainer}>
        <Skeleton className={styles.skeletonCard} />
        <Skeleton className={styles.skeletonCard} />
        <Skeleton className={styles.skeletonCard} />
      </div>
    );
  }

  return (
    <div className={`${styles.listContainer} ${className ?? ""}`}>
      {/* Info banner for local duties showing visibility window */}
      {dutyTypeTab === "local" && !settingsLoading && publicSettings && (
        <div className={styles.visibilityBanner}>
          <Timer size={14} className={styles.visibilityBannerIcon} />
          <span>
            Each duty is visible for{" "}
            <strong>{publicSettings.dutyVisibilitySeconds}s</strong>. After it
            expires, a {publicSettings.dutyCooldownSeconds}s cooldown applies
            before it reappears.
          </span>
        </div>
      )}

      {!duties || duties.length === 0 ? (
        <div className={styles.emptyState}>
          <Inbox size={48} className={styles.emptyIcon} />
          <h3>No Available Duties</h3>
          <p>
            No open duties found matching your criteria. Try expanding your
            range or checking later.
          </p>
        </div>
      ) : (
        duties.map((duty) => {
          const distanceFromDriver =
            driverLat !== null &&
            driverLng !== null &&
            duty.pickLat !== null &&
            duty.pickLng !== null
              ? haversineKm(driverLat, driverLng, duty.pickLat, duty.pickLng)
              : null;

          return (
            <div key={duty.id} className={styles.dutyWrapper}>
              {distanceFromDriver !== null && (
                <div className={styles.distanceBadge}>
                  <Navigation size={12} /> {distanceFromDriver.toFixed(1)} km from you
                </div>
              )}
              <DutyCard duty={duty} isUserMode={false} />
            </div>
          );
        })
      )}
    </div>
  );
};