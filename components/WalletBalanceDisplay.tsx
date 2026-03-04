import React from "react";
import { Wallet, AlertTriangle } from "lucide-react";
import { useAuth } from "../helpers/useAuth";
import { useCommtactWalletBalance } from "../helpers/walletHooks";
import { Skeleton } from "./Skeleton";
import styles from "./WalletBalanceDisplay.module.css";

interface WalletBalanceDisplayProps {
  className?: string;
  showWarning?: boolean;
  minRequired?: number;
}

interface WalletBalanceData {
  balance: number;
}

export const WalletBalanceDisplay: React.FC<WalletBalanceDisplayProps> = ({
  className,
  showWarning = false,
  minRequired = 500,
}) => {
  const { authState } = useAuth();
  const user = authState.type === "authenticated" ? authState.user : null;
  const phone = user?.phone;

  const { data, isFetching } = useCommtactWalletBalance(phone || "");

  if (authState.type === "loading") {
    return <Skeleton className={`${styles.skeleton} ${className || ""}`} />;
  }

  if (!user || !phone) {
    return (
      <div className={`${styles.container} ${className || ""}`}>
        <Wallet size={16} className={styles.mutedIcon} />
        <span className={styles.label}>Connect phone to view balance</span>
      </div>
    );
  }

  if (isFetching) {
    return <Skeleton className={`${styles.skeleton} ${className || ""}`} />;
  }

  const balance = (data as WalletBalanceData | undefined)?.balance;

  if (typeof balance !== "number") {
    return (
      <div className={`${styles.container} ${styles.error} ${className || ""}`}>
        <Wallet size={16} />
        <span>Balance unavailable</span>
      </div>
    );
  }

  const isInsufficient = showWarning && balance < minRequired;

  return (
    <div
      className={`${styles.container} ${isInsufficient ? styles.warning : ""} ${className || ""}`}
    >
      {isInsufficient ? (
        <AlertTriangle size={16} className={styles.warningIcon} />
      ) : (
        <Wallet size={16} />
      )}
      <span className={styles.label}>Balance:</span>
      <span className={styles.amount}>${balance.toFixed(2)}</span>
      {isInsufficient && (
        <span className={styles.warningText}>
          (Min: ${minRequired})
        </span>
      )}
    </div>
  );
};