import React from "react";
import { Phone, Car, User, CheckCircle2, ShieldCheck } from "lucide-react";
import { Button } from "./Button";
import styles from "./DutyContactCard.module.css";

interface DutyContactCardProps {
  variant: "driver-info" | "poster-info";
  name: string;
  phone: string | null;
  // For driver info
  carDetails?: {
    brand: string | null;
    model: string | null;
    number: string | null;
  };
  photos?: {
    driverUrl: string | null;
    carUrl: string | null;
  };
  children?: React.ReactNode;
  className?: string;
}

export const DutyContactCard = ({
  variant,
  name,
  phone,
  carDetails,
  photos,
  children,
  className,
}: DutyContactCardProps) => {
  const isDriverInfo = variant === "driver-info";

  return (
    <div className={`${styles.card} ${className || ""}`}>
      <div className={styles.header}>
        <div className={styles.iconWrapper}>
          {isDriverInfo ? <ShieldCheck size={20} /> : <User size={20} />}
        </div>
        <h3 className={styles.title}>
          {isDriverInfo ? "Accepted Driver Details" : "Duty Poster Contact"}
        </h3>
      </div>

      <div className={styles.content}>
        <div className={styles.infoRow}>
          <div className={styles.label}>Name</div>
          <div className={styles.value}>{name}</div>
        </div>

        {phone && (
          <div className={styles.infoRow}>
            <div className={styles.label}>Phone</div>
            <div className={styles.valueWithAction}>
              {phone}
              <Button asChild size="sm" variant="outline">
                <a href={`tel:${phone}`}>
                  <Phone size={14} /> Call
                </a>
              </Button>
            </div>
          </div>
        )}

        {isDriverInfo && carDetails && (
          <>
            <div className={styles.separator} />
            <div className={styles.infoRow}>
              <div className={styles.label}>Car Details</div>
              <div className={styles.value}>
                {carDetails.brand} {carDetails.model}
              </div>
              <div className={styles.subValue}>{carDetails.number}</div>
            </div>
          </>
        )}

        {isDriverInfo && photos && (
          <div className={styles.photosGrid}>
            {photos.driverUrl && (
              <div className={styles.photoContainer}>
                <span className={styles.photoLabel}>Driver</span>
                <img
                  src={photos.driverUrl}
                  alt="Driver"
                  className={styles.driverPhoto}
                />
              </div>
            )}
            {photos.carUrl && (
              <div className={styles.photoContainer}>
                <span className={styles.photoLabel}>Car</span>
                <img
                  src={photos.carUrl}
                  alt="Car"
                  className={styles.carPhoto}
                />
              </div>
            )}
          </div>
        )}

        {children}

        <div className={styles.footer}>
          <CheckCircle2 size={16} className={styles.successIcon} />
          <span>Duty Accepted</span>
        </div>
      </div>
    </div>
  );
};