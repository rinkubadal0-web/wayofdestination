import React from "react";
import { User, Phone, Car, Image as ImageIcon, Star, Check } from "lucide-react";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Avatar, AvatarFallback, AvatarImage } from "./Avatar";
import { BidWithBidderDetails } from "../endpoints/duties/detail_GET.schema";
import styles from "./DutyBidCard.module.css";

interface DutyBidCardProps {
  bid: BidWithBidderDetails;
  isPoster: boolean;
  isDutyAccepted: boolean;
  isAccepting?: boolean;
  onAccept?: (bidId: number) => void;
}

export const DutyBidCard: React.FC<DutyBidCardProps> = ({
  bid,
  isPoster,
  isDutyAccepted,
  isAccepting = false,
  onAccept,
}) => {
  const isBidAccepted = bid.status === "accepted";
  const isBidRejected = bid.status === "rejected";

  const getBadgeVariant = () => {
    if (isBidAccepted) return "success";
    if (isBidRejected) return "destructive";
    return "outline";
  };

  // If user is poster, show detailed view
  if (isPoster) {
    return (
      <div
        className={`${styles.card} ${isBidAccepted ? styles.cardAccepted : ""}`}
      >
        <div className={styles.header}>
          <div className={styles.userInfo}>
            <Avatar className={styles.avatar}>
              <AvatarImage
                src={bid.bidderDriverPhotoUrl || undefined}
                alt={bid.bidderName}
              />
              <AvatarFallback>{bid.bidderName.substring(0, 2)}</AvatarFallback>
            </Avatar>
            <div className={styles.userMeta}>
              <div className={styles.userName}>{bid.bidderName}</div>
              <div className={styles.ratingRow}>
                <Star size={12} className={styles.starIcon} fill="currentColor" />
                <span>Rating: N/A</span>
              </div>
            </div>
          </div>
          <Badge variant={getBadgeVariant()} className={styles.statusBadge}>
            {bid.status}
          </Badge>
        </div>

        <div className={styles.vehicleInfo}>
          <div className={styles.vehicleInfoLayout}>
            <div className={styles.vehicleDetails}>
              <div className={styles.vehicleRow}>
                <Car size={14} className={styles.iconSmall} />
                <span className={styles.vehicleText}>
                  {bid.bidderCarBrandName} {bid.bidderCarModelName}
                </span>
                {bid.bidderCarTypeName && (
                  <Badge variant="secondary" className={styles.tinyBadge}>
                    {bid.bidderCarTypeName}
                  </Badge>
                )}
              </div>
              <div className={styles.vehicleRow}>
                <span className={styles.plateNumber}>{bid.bidderCarNumber}</span>
              </div>
            </div>
            {bid.bidderCarPhotoUrl && (
              <a
                href={bid.bidderCarPhotoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.carPhotoThumbnailWrapper}
                title="View full car photo"
              >
                <img 
                  src={bid.bidderCarPhotoUrl} 
                  alt="Car" 
                  className={styles.carPhotoThumbnail} 
                />
              </a>
            )}
          </div>
        </div>

        <div className={styles.financialContainer}>
          <div className={styles.financials}>
          <div className={styles.financialItem}>
            <span className={styles.financialLabel}>Driver Earns</span>
            <span className={styles.financialValue}>
              {bid.offeredDriverEarn}
            </span>
          </div>
          <div className={styles.financialItem}>
            <span className={styles.financialLabel}>Commission</span>
            <span className={styles.financialValue}>
              {bid.offeredCommission}
            </span>
          </div>
          </div>
          <div className={styles.allInclusiveBadge}>
            <Check size={12} />
            <span>All-Inclusive (Toll + Parking + Tax)</span>
          </div>
        </div>

        {/* Contact section - only show when accepted */}
        {isBidAccepted && bid.bidderPhone && (
          <div className={styles.contactSection}>
            <div className={styles.contactLabel}>Contact</div>
            <a
              href={`tel:${bid.bidderPhone}`}
              className={styles.contactPhone}
              onClick={(e) => e.stopPropagation()}
            >
              <Phone size={14} className={styles.iconSmall} />
              {bid.bidderPhone}
            </a>
          </div>
        )}

        {!isDutyAccepted && bid.status === "pending" && onAccept && (
          <Button
            size="sm"
            variant="secondary"
            className={styles.actionButton}
            onClick={() => onAccept(bid.id)}
            disabled={isAccepting}
          >
            {isAccepting ? "Accepting..." : "Accept Offer"}
          </Button>
        )}
      </div>
    );
  }

  // Simplified view for regular users (their own bid)
  return (
    <div
      className={`${styles.card} ${isBidAccepted ? styles.cardAccepted : ""}`}
    >
      <div className={styles.header}>
        <div className={styles.userInfoSimple}>
          <User size={14} className={styles.iconSmall} />
          <span className={styles.userName}>{bid.bidderName} (You)</span>
        </div>
        <Badge variant={getBadgeVariant()} className={styles.statusBadge}>
          {bid.status}
        </Badge>
      </div>

      <div className={styles.financials}>
        <div className={styles.financialItem}>
          <span className={styles.financialLabel}>Offer</span>
          <span className={styles.financialValue}>{bid.offeredDriverEarn}</span>
        </div>
        <div className={styles.financialItem}>
          <span className={styles.financialLabel}>Comm</span>
          <span className={styles.financialValue}>{bid.offeredCommission}</span>
        </div>
      </div>
    </div>
  );
};