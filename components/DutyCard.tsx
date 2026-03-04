import React from "react";
import { Link } from "react-router-dom";
import { MapPin, Calendar, Clock, User, X, Navigation, Map, Users } from "lucide-react";
import { OutputType } from "../endpoints/duties/list_GET.schema";
import { DutyMapPreview } from "./DutyMapPreview";
import { Badge } from "./Badge";
import { Button } from "./Button";
import styles from "./DutyCard.module.css";

interface DutyCardProps {
  duty: OutputType[number];
  className?: string;
  currentUserId?: number;
  onCancel?: (dutyId: number) => void;
  isCancelling?: boolean;
  isUserMode?: boolean;
}

export const DutyCard: React.FC<DutyCardProps> = ({
  duty,
  className,
  currentUserId,
  onCancel,
  isCancelling,
  isUserMode = false,
}) => {
  const showCancelButton =
    currentUserId !== undefined &&
    currentUserId === duty.posterId &&
    (duty.status === "open" || duty.status === "accepted") &&
    onCancel;

  const hasDistance =
    duty.estimatedDistance !== null &&
    duty.estimatedDistance !== undefined &&
    String(duty.estimatedDistance).trim() !== "" &&
    parseFloat(String(duty.estimatedDistance)) > 0;

  const seatPercentage = Math.min(
    100,
    Math.max(0, (duty.bookedSeats / duty.totalSeats) * 100)
  );

  let seatStatusClass = styles.seatAvailable;
  if (seatPercentage >= 100) {
    seatStatusClass = styles.seatFull;
  } else if (seatPercentage >= 75) {
    seatStatusClass = styles.seatNearFull;
  }

  return (
    <div className={`${styles.card} ${className || ""}`}>
      <DutyMapPreview
        pickLat={duty.pickLat}
        pickLng={duty.pickLng}
        pickCity={duty.pickCity}
        dropLat={duty.dropLat}
        dropLng={duty.dropLng}
        dropCity={duty.dropCity}
        estimatedDistance={duty.estimatedDistance}
      />
      
      <div className={styles.cardHeader}>
        <div className={styles.badges}>
          <Badge variant="secondary">{duty.carTypeName}</Badge>
          <Badge variant="outline" className={styles.rideTypeBadge}>
            {duty.rideType.replace("_", " ")}
          </Badge>
          {duty.status !== "open" && (
            <Badge variant={duty.status === "accepted" ? "success" : duty.status === "completed" ? "default" : "destructive"}>
              {duty.status}
            </Badge>
          )}
        </div>
        <div className={styles.dateTime}>
          <div className={styles.dateRow}>
            <Calendar size={14} />
            <span>
              {new Intl.DateTimeFormat("en-IN", {
                month: "short",
                day: "numeric",
                year: "numeric",
              }).format(new Date(duty.dutyDate))}
            </span>
          </div>
          <div className={styles.dateRow}>
            <Clock size={14} />
            <span>{duty.dutyTime}</span>
          </div>
        </div>
      </div>

      <div className={styles.route}>
        <div className={styles.location}>
          <div className={styles.locationIcon}>
            <div className={styles.dot} />
            <div className={styles.line} />
          </div>
          <div className={styles.locationDetails}>
            <span className={styles.city}>{duty.pickCity}</span>
            <span className={styles.address}>
              {duty.pickAddress}
              <button 
                type="button"
                className={styles.locationCheckBtn}
                onClick={(e) => {
                  e.stopPropagation();
                  window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(duty.pickAddress + ', ' + duty.pickCity)}`, '_blank');
                }}
                title="Open in Google Maps"
              >
                <Map size={14} />
              </button>
            </span>
          </div>
        </div>
        <div className={styles.location}>
          <div className={styles.locationIcon}>
            <MapPin size={14} className={styles.pinIcon} />
          </div>
          <div className={styles.locationDetails}>
            <span className={styles.city}>{duty.dropCity}</span>
            <span className={styles.address}>
              {duty.dropAddress}
              <button 
                type="button"
                className={styles.locationCheckBtn}
                onClick={(e) => {
                  e.stopPropagation();
                  window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(duty.dropAddress + ', ' + duty.dropCity)}`, '_blank');
                }}
                title="Open in Google Maps"
              >
                <Map size={14} />
              </button>
            </span>
          </div>
        </div>
        {hasDistance && (
          <div className={styles.distanceBadge}>
            <Navigation size={12} />
            <span>~{parseFloat(String(duty.estimatedDistance)).toLocaleString("en-IN")} km</span>
          </div>
        )}
      </div>

      <div className={styles.seatInfo}>
        <div className={styles.seatLabel}>
          <Users size={14} />
          <span>
            Seats: {duty.bookedSeats}/{duty.totalSeats}
          </span>
        </div>
        <div className={styles.seatBar}>
          <div
            className={`${styles.seatFill} ${seatStatusClass}`}
            style={{ width: `${seatPercentage}%` }}
          />
        </div>
      </div>

      <div className={styles.financials}>
        <div className={styles.amountRow}>
          <span className={styles.label}>{isUserMode ? "Ride Fare" : "Total"}</span>
          <span className={styles.amount}>₹{duty.totalAmount}</span>
        </div>
        {!isUserMode && (
          <div className={styles.subAmounts}>
            <div className={styles.subAmount}>
              <span>Driver: ₹{duty.driverEarn}</span>
            </div>
            <div className={styles.subAmount}>
              <span>Comm: ₹{duty.commission}</span>
            </div>
          </div>
        )}
        <div className={styles.inclusiveText}>Toll + Parking + Tax Included</div>
      </div>

      <div className={styles.cardFooter}>
        <div className={styles.poster}>
          <User size={14} />
          <span>{duty.posterName}</span>
        </div>
        <div className={styles.actions}>
          {showCancelButton && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => onCancel(duty.id)}
              disabled={isCancelling}
            >
              {isCancelling ? (
                "Cancelling..."
              ) : (
                <>
                  <X size={14} /> Cancel
                </>
              )}
            </Button>
          )}
          <Button asChild size="sm" variant="primary">
            <Link to={`/duties/${duty.id}`}>View Details</Link>
          </Button>
        </div>
      </div>
    </div>
  );
};