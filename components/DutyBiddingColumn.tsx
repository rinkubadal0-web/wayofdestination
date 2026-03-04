import React, { useMemo } from "react";
import { Navigation, User, CheckCircle2, AlertCircle, Lock } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "./Button";
import { DutyBidCard } from "./DutyBidCard";
import { DutyContactCard } from "./DutyContactCard";
import { DutyAssignmentEditor } from "./DutyAssignmentEditor";
import { DutyOtpSection } from "./DutyOtpSection";
import {
  Form,
  FormControl,
  FormDescription,
  FormItem,
  FormLabel,
  FormMessage,
  useForm,
} from "./Form";
import { Input } from "./Input";
import { z } from "zod";
import { OutputType } from "../endpoints/duties/detail_GET.schema";
import { useCreateBid } from "../helpers/useCreateBid";
import { useAcceptBid } from "../helpers/useAcceptBid";
import { useCompleteDuty } from "../helpers/useCompleteDuty";
import { useDutyOnWay } from "../helpers/useDutyOnWay";
import styles from "./DutyBiddingColumn.module.css";

const bidSchema = z.object({
  bidderName: z.string().min(2, "Name is required"),
  offeredDriverEarn: z.coerce.number().positive("Amount must be positive"),
});

type BidFormValues = z.infer<typeof bidSchema>;

interface DutyBiddingColumnProps {
  duty: OutputType;
  isUserPoster: boolean;
  isAssignedDriver: boolean;
  isUserMode: boolean;
  hasSufficientBalance: boolean;
  minWalletBalance: number;
  userName: string;
  userId: number | null;
  isOutstationSubscriptionRequired: boolean;
  hasOutstationSubscription: boolean;
  className?: string;
}

export const DutyBiddingColumn: React.FC<DutyBiddingColumnProps> = ({
  duty,
  isUserPoster,
  isAssignedDriver,
  isUserMode,
  hasSufficientBalance,
  minWalletBalance,
  userName,
  userId,
  isOutstationSubscriptionRequired,
  hasOutstationSubscription,
  className,
}) => {
  const { mutate: createBid, isPending: isBidding } = useCreateBid();
  const { mutate: acceptBid, isPending: isAccepting } = useAcceptBid();
  const { mutate: completeDuty, isPending: isCompleting } = useCompleteDuty();
  const { mutate: setOnWay, isPending: isSettingOnWay } = useDutyOnWay();

  const isAccepted = duty.status === "accepted";
  const isOnWay = duty.status === "on_way";
  const isCompleted = duty.status === "completed";
  const isOpen = duty.status === "open";
  const showAcceptedDutyView =
    (isAccepted || isOnWay) && (isUserPoster || isAssignedDriver);

  const acceptedBid = useMemo(
    () => duty.bids.find((b) => b.status === "accepted"),
    [duty.bids]
  );

  // Subscription gate: outstation duty requires subscription but driver doesn't have one
  const isSubscriptionGated =
    isOutstationSubscriptionRequired && !hasOutstationSubscription;

  const canPlaceBid =
    isOpen &&
    !isUserPoster &&
    hasSufficientBalance &&
    !isUserMode &&
    !isSubscriptionGated;

  const offeredCommission = (amount: number) => {
    return (parseFloat(duty.totalAmount as string) - amount).toFixed(2);
  };

  const bidForm = useForm({
    defaultValues: {
      bidderName: userName || "",
      offeredDriverEarn: 0,
    },
    schema: bidSchema,
  });

  React.useEffect(() => {
    if (userName) {
      bidForm.setValues((prev) => ({ ...prev, bidderName: userName }));
    }
  }, [userName, bidForm.setValues]);

  const handleBidSubmit = (values: BidFormValues) => {
    createBid(
      {
        dutyId: duty.id,
        offeredDriverEarn: values.offeredDriverEarn,
      },
      {
        onSuccess: () => {
          toast.success("Bid placed successfully!");
          bidForm.setValues({ bidderName: userName || "", offeredDriverEarn: 0 });
        },
        onError: (err) => {
          toast.error(`Failed to place bid: ${err.message}`);
        },
      }
    );
  };

  const handleAcceptBid = (bidId: number) => {
    acceptBid(
      { bidId },
      {
        onSuccess: () => {
          toast.success("Bid accepted!");
        },
        onError: (err) => {
          toast.error(`Failed to accept bid: ${err.message}`);
        },
      }
    );
  };

  const handleCompleteDuty = () => {
    completeDuty(duty.id, {
      onSuccess: () => {
        toast.success("Duty marked as completed!");
      },
      onError: (err) => {
        toast.error(`Failed to complete duty: ${err.message}`);
      },
    });
  };

  const handleOnWayDuty = () => {
    setOnWay(
      { dutyId: duty.id },
      {
        onSuccess: () => {
          toast.success("Status updated to On Way!");
        },
        onError: (err) => {
          toast.error(`Failed to update status: ${err.message}`);
        },
      }
    );
  };

  // Compute visible bids for the list
  const visibleBids = useMemo(() => {
    if (isUserPoster) return duty.bids;
    return duty.bids.filter((b) => b.bidderId === userId);
  }, [duty.bids, isUserPoster, userId]);

  return (
    <div className={`${styles.column} ${className || ""}`}>
      {/* Bid Form or Subscription Gate */}
      {isOpen && !isUserPoster && !isUserMode && (
        <>
          {isSubscriptionGated ? (
            <div className={`${styles.card} ${styles.subscriptionGateCard}`}>
              <Lock size={32} className={styles.lockIcon} />
              <h3 className={styles.subscriptionGateTitle}>
                🔒 Subscribe to Unlock Outstation Bidding
              </h3>
              <p className={styles.subscriptionGateText}>
                An active subscription is required to place bids on outstation
                duties (round trips &amp; tours).
              </p>
              <Button asChild className={styles.subscribeButton}>
                <Link to="/driver/subscription">Get Subscription</Link>
              </Button>
            </div>
          ) : (
            <div className={styles.card}>
              <h3 className={styles.cardTitle}>Place Your Bid</h3>

              {!hasSufficientBalance && (
                <div className={styles.insufficientWarning}>
                  <AlertCircle size={16} />
                  <p>
                    Insufficient balance. Minimum ₹{minWalletBalance} required
                    to place bids.
                  </p>
                </div>
              )}

              <Form {...bidForm}>
                <form
                  onSubmit={bidForm.handleSubmit(handleBidSubmit)}
                  className={styles.bidForm}
                >
                  <FormItem name="bidderName">
                    <FormLabel>Your Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter your name"
                        value={bidForm.values.bidderName}
                        onChange={(e) =>
                          bidForm.setValues((prev) => ({
                            ...prev,
                            bidderName: e.target.value,
                          }))
                        }
                        disabled={true}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                  <FormItem name="offeredDriverEarn">
                    <FormLabel>Offered Driver Earn</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="Amount"
                        value={bidForm.values.offeredDriverEarn || ""}
                        onChange={(e) =>
                          bidForm.setValues((prev) => ({
                            ...prev,
                            offeredDriverEarn: parseFloat(e.target.value),
                          }))
                        }
                        disabled={!canPlaceBid}
                      />
                    </FormControl>
                    <FormDescription>
                      Commission:{" "}
                      {offeredCommission(bidForm.values.offeredDriverEarn)}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                  <Button
                    type="submit"
                    disabled={!canPlaceBid || isBidding}
                    className={styles.bidButton}
                  >
                    {isBidding ? "Submitting..." : "Submit Bid"}
                  </Button>
                </form>
              </Form>
            </div>
          )}
        </>
      )}

      {/* Poster notice */}
      {isUserPoster && isOpen && (
        <div className={`${styles.card} ${styles.posterCard}`}>
          <User size={32} className={styles.posterIcon} />
          <h3>You Posted This Duty</h3>
          <p>
            You cannot bid on your own duty. Review bids below to accept one.
          </p>
        </div>
      )}

      {/* Accepted / On Way view for involved parties */}
      {(isAccepted || isOnWay) && showAcceptedDutyView && acceptedBid && (
        <>
          {isUserPoster ? (
            <>
              <DutyContactCard
                variant="driver-info"
                name={acceptedBid.bidderName}
                phone={acceptedBid.bidderPhone}
                carDetails={{
                  brand: acceptedBid.bidderCarBrandName,
                  model: acceptedBid.bidderCarModelName,
                  number: acceptedBid.bidderCarNumber,
                }}
                photos={{
                  driverUrl: acceptedBid.bidderDriverPhotoUrl,
                  carUrl: acceptedBid.bidderCarPhotoUrl,
                }}
              />

              <DutyAssignmentEditor
                dutyId={duty.id}
                currentCabId={duty.assignedCabId}
                currentDriverId={duty.assignedDriverId}
                currentOwnerDriverId={duty.assignedOwnerDriverId}
                currentCabRegistration={duty.assignedCabRegistration}
                currentDriverName={duty.assignedDriverName}
                currentOwnerDriverName={duty.assignedOwnerDriverName}
              />
            </>
          ) : isAssignedDriver ? (
            <DutyContactCard
              variant="poster-info"
              name={duty.posterName}
              phone={duty.posterPhone}
            >
              <div className={styles.driverActions}>
                {isAccepted && (
                  <Button
                    variant="primary"
                    className={styles.actionButton}
                    onClick={handleOnWayDuty}
                    disabled={isSettingOnWay}
                  >
                    <Navigation size={16} />
                    {isSettingOnWay ? "Updating..." : "On Way"}
                  </Button>
                )}
                <Button
                  variant={isAccepted ? "outline" : "primary"}
                  className={styles.actionButton}
                  onClick={handleCompleteDuty}
                  disabled={isCompleting}
                >
                  {isCompleting ? "Completing..." : "Mark as Completed"}
                </Button>
              </div>
            </DutyContactCard>
          ) : null}
        </>
      )}

      {/* Generic accepted card */}
      {isAccepted && !showAcceptedDutyView && (
        <div className={`${styles.card} ${styles.acceptedCard}`}>
          <CheckCircle2 size={32} className={styles.successIcon} />
          <h3>Duty Accepted</h3>
          <p>This duty has been assigned to a driver.</p>
        </div>
      )}

      {/* Generic on_way card */}
      {isOnWay && !showAcceptedDutyView && (
        <div className={`${styles.card} ${styles.acceptedCard}`}>
          <Navigation size={32} className={styles.successIcon} />
          <h3>Driver On Way</h3>
          <p>The driver is currently en route.</p>
        </div>
      )}

      {/* Completed card */}
      {isCompleted && (
        <div className={`${styles.card} ${styles.completedCard}`}>
          <CheckCircle2 size={32} className={styles.successIcon} />
          <h3>Duty Completed</h3>
          <p>This trip has been successfully completed.</p>
        </div>
      )}

      {/* OTP Section */}
      {(isAccepted || isOnWay) && (isUserPoster || isAssignedDriver) && (
        <DutyOtpSection
          dutyId={duty.id}
          totalSeats={duty.totalSeats}
          bookedSeats={duty.bookedSeats}
          isPoster={isUserPoster}
          isDriver={isAssignedDriver}
          dutyStatus={duty.status}
        />
      )}

      {/* Bids List */}
      {isOpen && (
        <div className={styles.bidsList}>
          <h3 className={styles.listTitle}>
            {isUserPoster
              ? `All Bids (${visibleBids.length})`
              : `Your Bids (${visibleBids.length})`}
          </h3>

          {visibleBids.length === 0 ? (
            <div className={styles.emptyBids}>
              <AlertCircle size={24} />
              <p>
                {isUserPoster
                  ? "No bids received yet."
                  : "You haven't placed any bids yet."}
              </p>
            </div>
          ) : (
            <div className={styles.bidsStack}>
              {visibleBids.map((bid) => (
                <DutyBidCard
                  key={bid.id}
                  bid={bid}
                  isPoster={isUserPoster}
                  isDutyAccepted={isAccepted}
                  onAccept={handleAcceptBid}
                  isAccepting={isAccepting}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};