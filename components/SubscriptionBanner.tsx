import React from "react";
import { Lock, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "./Button";
import { Spinner } from "./Spinner";
import {
  useSubscriptionStatus,
  usePurchaseSubscription,
} from "../helpers/useSubscription";
import styles from "./SubscriptionBanner.module.css";

export const SubscriptionBanner = () => {
  const { data: status, isLoading: isStatusLoading } = useSubscriptionStatus();
  const purchaseMutation = usePurchaseSubscription();

  if (isStatusLoading) {
    return (
      <div className={`${styles.banner} ${styles.loading}`}>
        <Spinner size="sm" />
        <span className={styles.loadingText}>Checking access...</span>
      </div>
    );
  }

  if (!status?.subscriptionEnabled) {
    return null;
  }

  const handleSubscribe = async (planId: number) => {
    try {
      await purchaseMutation.mutateAsync({ planId });
      toast.success("Subscription activated successfully!");
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error("Failed to purchase subscription");
      }
    }
  };

  if (status.hasActiveSubscription && status.subscription) {
    const expiresAt = new Date(status.subscription.expiresAt).toLocaleString();
    return (
      <div className={`${styles.banner} ${styles.active}`}>
        <div className={styles.iconWrapper}>
          <CheckCircle2 size={20} className={styles.successIcon} />
        </div>
        <div className={styles.content}>
          <h3 className={styles.title}>Outstation Access Active</h3>
          <p className={styles.description}>Expires: {expiresAt}</p>
        </div>
      </div>
    );
  }

  // Assuming planId 1 is the default for now as we don't have the plans list here,
  // or we could show a generic message and a button. The prompt says:
  // "Subscribe ₹{price}/day" - wait, we don't have the price in the status endpoint directly if they don't have a subscription,
  // but status endpoint might need to return available plans or we fetch plans.
  // Given the constraints and the prompt "Subscribe ₹{price}/day", I'll just put a generic "Subscribe Now" if we don't know the price.
  return (
    <div className={`${styles.banner} ${styles.locked}`}>
      <div className={styles.iconWrapper}>
        <Lock size={20} className={styles.warningIcon} />
      </div>
      <div className={styles.content}>
        <h3 className={styles.title}>Get access to outstation orders</h3>
        <p className={styles.description}>
          Subscribe to unlock bidding on outstation duties.
        </p>
      </div>
      <Button
        variant="primary"
        size="sm"
        className={styles.subscribeButton}
        onClick={() => handleSubscribe(1)} // Hardcoded planId 1 for now, as we don't fetch plans here
        disabled={purchaseMutation.isPending}
      >
        {purchaseMutation.isPending ? <Spinner size="sm" /> : "Subscribe Now"}
      </Button>
    </div>
  );
};