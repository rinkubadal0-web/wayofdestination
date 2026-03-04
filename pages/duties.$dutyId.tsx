import React, { useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../helpers/useAuth";
import { WalletBalanceDisplay } from "../components/WalletBalanceDisplay";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Edit2,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import { useDutyDetail } from "../helpers/useDutyDetail";
import { useCancelDuty } from "../helpers/useCancelDuty";
import { usePublicSettings } from "../helpers/usePublicSettings";
import { useAppMode } from "../helpers/useAppMode";
import { useSubscriptionStatus } from "../helpers/useSubscription";
import { RouteDistanceCard } from "../components/RouteDistanceCard";
import { LiveTrackingMap } from "../components/LiveTrackingMap";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { Skeleton } from "../components/Skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "../components/Dialog";
import { DutyBiddingColumn } from "../components/DutyBiddingColumn";
import styles from "./duties.$dutyId.module.css";

const DEFAULT_MIN_WALLET_BALANCE = 500;

export default function DutyDetailPage() {
  const { dutyId } = useParams<{ dutyId: string }>();
  const { isUserMode } = useAppMode();
  const navigate = useNavigate();
  const id = parseInt(dutyId || "0");

  const { authState } = useAuth();
  const { data: duty, isLoading, error } = useDutyDetail(id);
  const { data: publicSettings } = usePublicSettings();
  const { data: subscriptionStatus } = useSubscriptionStatus();
  const { mutate: cancelDuty, isPending: isCancelling } = useCancelDuty();

  const [isCancelDialogOpen, setIsCancelDialogOpen] = React.useState(false);

  const user = authState.type === "authenticated" ? authState.user : null;

  // Use dynamic min wallet balance from public settings, fall back to 500
  const minWalletBalance: number =
    (publicSettings as (typeof publicSettings & { minWalletBalance?: number }) | undefined)
      ?.minWalletBalance ?? DEFAULT_MIN_WALLET_BALANCE;

  const userWalletBalance = user ? parseFloat(user.walletBalance) : 0;

  // Check if current user is the poster
  const isUserPoster = useMemo(() => {
    return !!(user && duty && user.id === duty.posterId);
  }, [user, duty]);

  const isAssignedDriver = useMemo(() => {
    return !!(user && duty && user.id === duty.assignedDriverId);
  }, [user, duty]);

  // Check if user has sufficient balance
  const hasSufficientBalance = userWalletBalance >= minWalletBalance;

  const isAccepted = duty?.status === "accepted";
  const isCompleted = duty?.status === "completed";

  // Outstation subscription check
  const isOutstationDuty =
    duty?.rideType === "round_trip" || duty?.rideType === "tour";
  const subscriptionEnabled = subscriptionStatus?.subscriptionEnabled ?? false;
  const hasActiveSubscription =
    subscriptionStatus?.hasActiveSubscription ?? false;

  // Subscription is required for outstation if: duty is outstation AND subscription feature is enabled
  const isOutstationSubscriptionRequired =
    isOutstationDuty && subscriptionEnabled;

  const handleCancelDuty = () => {
    if (!duty) return;
    cancelDuty(
      { dutyId: duty.id },
      {
        onSuccess: () => {
          toast.success("Duty cancelled successfully");
          setIsCancelDialogOpen(false);
          navigate("/");
        },
        onError: (err) => {
          toast.error(`Failed to cancel duty: ${err.message}`);
          setIsCancelDialogOpen(false);
        },
      }
    );
  };

  // Determine if cancel button should be shown
  const showCancelButton = useMemo(() => {
    if (!duty) return false;
    // Poster can cancel if Open or Accepted
    if (isUserPoster && (duty.status === "open" || duty.status === "accepted")) {
      return true;
    }
    // Assigned Driver can cancel if Accepted
    if (isAssignedDriver && duty.status === "accepted") {
      return true;
    }
    return false;
  }, [duty, isUserPoster, isAssignedDriver]);

  // Determine if edit button should be shown
  const showEditButton = useMemo(() => {
    if (!duty) return false;
    // Poster can edit only if Open
    return isUserPoster && duty.status === "open";
  }, [duty, isUserPoster]);

  if (isLoading) {
    return (
      <div className={styles.container}>
        <Skeleton className={styles.skeletonHeader} />
        <div className={styles.grid}>
          <Skeleton className={styles.skeletonCard} />
          <Skeleton className={styles.skeletonCard} />
        </div>
      </div>
    );
  }

  if (error || !duty) {
    return (
      <div className={styles.errorState}>
        <h2>Error loading duty details</h2>
        <p>{error?.message || "Duty not found"}</p>
        <Button onClick={() => navigate("/")} variant="outline">
          Go Home
        </Button>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.topBar}>
        <WalletBalanceDisplay
          showWarning={!hasSufficientBalance}
          minRequired={minWalletBalance}
        />
      </div>

      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate("/")}
        className={styles.backButton}
      >
        <ArrowLeft size={16} /> Back to Dashboard
      </Button>

      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <h1 className={styles.title}>Duty #{duty.id}</h1>
          <div className={styles.badges}>
            <Badge
              variant={
                isAccepted || isCompleted
                  ? "success"
                  : duty.status === "cancelled"
                    ? "destructive"
                    : "default"
              }
              className={styles.statusBadge}
            >
              {duty.status}
            </Badge>
            <Badge variant="secondary">{duty.carTypeName}</Badge>
            <Badge variant="outline">{duty.rideType.replace("_", " ")}</Badge>
          </div>
        </div>
        <div className={styles.headerRight}>
          <div className={styles.actionButtons}>
            {showEditButton && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(`/duties/${duty.id}/edit`)}
              >
                <Edit2 size={16} /> Edit
              </Button>
            )}

            {showCancelButton && (
              <Dialog open={isCancelDialogOpen} onOpenChange={setIsCancelDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="destructive" size="sm">
                    <XCircle size={16} /> Cancel Duty
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle className={styles.dialogTitle}>
                      <AlertTriangle className={styles.warningIcon} />
                      Confirm Cancellation
                    </DialogTitle>
                    <DialogDescription>
                      {isUserPoster ? (
                        "Are you sure you want to cancel this duty? This will permanently delete the duty and cannot be undone."
                      ) : (
                        <span>
                          Are you sure you want to cancel?
                          <br />
                          <br />
                          <span className={styles.chargeWarning}>
                            Note: A cancellation fee of{" "}
                            <strong>
                              ₹{publicSettings?.cancellationCharge || 0}
                            </strong>{" "}
                            will be deducted from your wallet for cancelling an
                            accepted duty.
                          </span>
                        </span>
                      )}
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <Button
                      variant="ghost"
                      onClick={() => setIsCancelDialogOpen(false)}
                      disabled={isCancelling}
                    >
                      Close
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={handleCancelDuty}
                      disabled={isCancelling}
                    >
                      {isCancelling ? "Cancelling..." : "Confirm Cancel"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
          <div className={styles.posterInfo}>
            <span className={styles.postedBy}>Posted by</span>
            <span className={styles.posterName}>{duty.posterName}</span>
            <span className={styles.postDate}>
              {new Intl.DateTimeFormat('en-IN', { month: 'short', day: 'numeric', hour: 'numeric', minute: 'numeric', hour12: true }).format(new Date(duty.createdAt || new Date()))}
            </span>
          </div>
        </div>
      </div>

      <div className={styles.grid}>
        {/* Left Column: Duty Details */}
        <div className={styles.detailsColumn}>
          <LiveTrackingMap
            dutyId={duty.id}
            dutyStatus={duty.status}
            pickLat={duty.pickLat ?? null}
            pickLng={duty.pickLng ?? null}
            dropLat={duty.dropLat ?? null}
            dropLng={duty.dropLng ?? null}
            pickCity={duty.pickCity}
            dropCity={duty.dropCity}
            isDriver={isAssignedDriver}
            isOwner={isUserPoster}
            className={styles.trackingMapCard}
          />
          <RouteDistanceCard
            pickCity={duty.pickCity}
            pickAddress={duty.pickAddress}
            dropCity={duty.dropCity}
            dropAddress={duty.dropAddress}
            destinationCity={duty.destinationCity}
            destinationAddress={duty.destinationAddress}
            stops={duty.stops}
            estimatedDistance={duty.estimatedDistance}
            perKmRate={publicSettings?.perKmRate}
            totalAmount={duty.totalAmount}
            rideType={duty.rideType}
            className={styles.routeDistanceCard}
          />

          <div className={styles.card}>
            <h3 className={styles.cardTitle}>Schedule</h3>
            <div className={styles.dateTimeRow}>
              <div className={styles.infoItem}>
                <Calendar className={styles.icon} size={18} />
                <div>
                  <div className={styles.label}>Date</div>
                  <div className={styles.value}>
                    {new Intl.DateTimeFormat('en-IN', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(duty.dutyDate))}
                  </div>
                </div>
              </div>
              <div className={styles.infoItem}>
                <Clock className={styles.icon} size={18} />
                <div>
                  <div className={styles.label}>Time</div>
                  <div className={styles.value}>{duty.dutyTime}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Bidding */}
        <DutyBiddingColumn
          duty={duty}
          isUserPoster={isUserPoster}
          isAssignedDriver={isAssignedDriver}
          isUserMode={isUserMode}
          hasSufficientBalance={hasSufficientBalance}
          minWalletBalance={minWalletBalance}
          userName={user?.displayName || ""}
          userId={user?.id ?? null}
          isOutstationSubscriptionRequired={isOutstationSubscriptionRequired}
          hasOutstationSubscription={hasActiveSubscription}
        />
      </div>
    </div>
  );
}