import React, { useMemo } from "react";
import { Navigation, Wallet, Info, Map } from "lucide-react";
import { Badge } from "./Badge";
import styles from "./RouteDistanceCard.module.css";

export interface RouteDistanceCardProps {
  pickCity: string;
  pickAddress: string;
  dropCity: string;
  dropAddress: string;
  destinationCity?: string | null;
  destinationAddress?: string | null;
  stops?: Array<{ stopOrder: number; city: string; address: string }>;
  estimatedDistance?: number | string | null;
  perKmRate?: number;
  totalAmount?: number | string | null;
  rideType?: "one_way" | "round_trip" | "tour" | "driver_hire";
  className?: string;
}

type RoutePointType = "pickup" | "stop" | "destination" | "drop";

interface RoutePoint {
  type: RoutePointType;
  city: string;
  address: string;
  label?: string;
}

export const RouteDistanceCard: React.FC<RouteDistanceCardProps> = ({
  pickCity,
  pickAddress,
  dropCity,
  dropAddress,
  destinationCity,
  destinationAddress,
  stops = [],
  estimatedDistance,
  perKmRate,
  totalAmount,
  rideType = "one_way",
  className = "",
}) => {
  // Build the sequence of points to render
  const routePoints = useMemo(() => {
    const points: RoutePoint[] = [
      {
        type: "pickup",
        city: pickCity,
        address: pickAddress,
        label: "PICKUP",
      },
    ];

    // Sort and add stops
    const sortedStops = [...(stops || [])].sort((a, b) => a.stopOrder - b.stopOrder);
    sortedStops.forEach((stop, index) => {
      points.push({
        type: "stop",
        city: stop.city,
        address: stop.address,
        label: `STOP ${index + 1}`,
      });
    });

    // Add destination if applicable (usually for round trips)
    if (
      rideType === "round_trip" &&
      destinationCity &&
      destinationCity.trim() !== ""
    ) {
      points.push({
        type: "destination",
        city: destinationCity,
        address: destinationAddress || "Destination",
        label: "DESTINATION / TURNAROUND",
      });
    }

    // Add final dropoff
    points.push({
      type: "drop",
      city: dropCity,
      address: dropAddress,
      label: "DROP",
    });

    return points;
  }, [
    pickCity,
    pickAddress,
    dropCity,
    dropAddress,
    destinationCity,
    destinationAddress,
    stops,
    rideType,
  ]);

  const parsedDistance = Number(estimatedDistance);
  const hasDistance = !isNaN(parsedDistance) && parsedDistance > 0;

  const parsedRate = Number(perKmRate);
  const hasRate = !isNaN(parsedRate) && parsedRate > 0;

  const calculatedEstimatedFare =
    hasDistance && hasRate ? parsedDistance * parsedRate : null;

  const hasTotalAmount = totalAmount !== undefined && totalAmount !== null && String(totalAmount).trim() !== "";

  return (
    <div className={`${styles.card} ${className}`}>
      {/* Route Visualization Section */}
      <div className={styles.routeSection}>
        {routePoints.map((point, index) => {
          const isLast = index === routePoints.length - 1;
          return (
            <div key={`${point.type}-${index}`} className={styles.routeRow}>
              <div className={styles.track}>
                <div className={`${styles.dot} ${styles[`dot_${point.type}`]}`} />
                {!isLast && <div className={styles.line} />}
              </div>
              <div className={styles.content}>
                <div className={styles.label}>{point.label}</div>
                <div className={styles.city}>{point.city}</div>
                <div className={styles.addressRow}>
                  <span className={styles.address} title={point.address}>
                    {point.address}
                  </span>
                  <button
                    type="button"
                    className={styles.mapLinkBtn}
                    onClick={() => {
                      window.open(
                        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(point.address + ', ' + point.city)}`,
                        '_blank'
                      );
                    }}
                    title="Open in Google Maps"
                    aria-label={`Open ${point.city} in Google Maps`}
                  >
                    <Map size={14} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Info & Financials Section */}
      <div className={styles.footerSection}>
        <div className={styles.infoRow}>
          {hasDistance ? (
            <Badge variant="outline" className={styles.distanceBadge}>
              <Navigation size={12} className={styles.iconMuted} />
              ~{parsedDistance.toLocaleString("en-IN")} km
            </Badge>
          ) : (
            <span className={styles.noDistance}>
              <Info size={14} /> Distance not specified
            </span>
          )}

          {hasRate && (
            <span className={styles.rateInfo}>@ ₹{parsedRate}/km</span>
          )}
        </div>

        <div className={styles.financialRow}>
          <div className={styles.fareContainer}>
            {hasTotalAmount ? (
              <>
                <span className={styles.fareLabel}>Total Fare</span>
                <span className={styles.fareAmount}>₹{totalAmount}</span>
              </>
            ) : calculatedEstimatedFare ? (
              <>
                <span className={styles.fareLabel}>Est. Fare</span>
                <span className={styles.fareAmount}>
                  ₹{calculatedEstimatedFare.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                </span>
              </>
            ) : (
              <span className={styles.fareLabel}>Fare TBD</span>
            )}
          </div>
          <div className={styles.walletIconWrapper}>
             <Wallet size={18} className={styles.walletIcon} />
          </div>
        </div>
      </div>
    </div>
  );
};