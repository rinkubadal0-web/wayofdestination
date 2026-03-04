import React, { useState, useEffect } from "react";
import { User } from "../helpers/User";
import { useAdminWalletMutations } from "../helpers/useAdminWalletMutations";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "./Dialog";
import { Button } from "./Button";
import { Input } from "./Input";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import styles from "./AdminDeductFundsDialog.module.css";

interface AdminDeductFundsDialogProps {
  user: User | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const AdminDeductFundsDialog = ({
  user,
  open,
  onOpenChange,
}: AdminDeductFundsDialogProps) => {
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const { deductFunds, isDeducting } = useAdminWalletMutations();

  // Reset form when dialog opens/closes or user changes
  useEffect(() => {
    if (open) {
      setAmount("");
      setDescription("");
    }
  }, [open, user]);

  const currentBalance = user ? parseFloat(user.walletBalance) : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      toast.error("Please enter a valid positive amount");
      return;
    }

    if (numAmount > currentBalance) {
      toast.error("Deduction amount cannot exceed current balance");
      return;
    }

    try {
      await deductFunds({
        userId: user.id,
        amount: numAmount,
        description: description || undefined,
      });
      onOpenChange(false);
    } catch (error) {
      // Error is handled by the mutation hook's onError
      console.error("Deduction failed:", error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Deduct Funds from Wallet</DialogTitle>
          <DialogDescription>
            Deduct funds from <strong>{user?.displayName}</strong>'s wallet.
            <br />
            Current Balance:{" "}
            <span className={styles.currentBalance}>
              ₹{user?.walletBalance ?? 0}
            </span>
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.warningBox}>
            <AlertTriangle className={styles.warningIcon} />
            <p className={styles.warningText}>
              This action will reduce the user's wallet balance. This cannot be undone.
            </p>
          </div>

          <div className={styles.field}>
            <label htmlFor="deduct-amount" className={styles.label}>
              Amount to Deduct (₹)
            </label>
            <Input
              id="deduct-amount"
              type="number"
              min="0.01"
              max={currentBalance}
              step="any"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={isDeducting}
              required
              autoFocus
            />
            {amount && parseFloat(amount) > currentBalance && (
              <span className={styles.errorText}>
                Amount exceeds current balance (₹{currentBalance})
              </span>
            )}
          </div>

          <div className={styles.field}>
            <label htmlFor="deduct-description" className={styles.label}>
              Reason for Deduction (Optional)
            </label>
            <Input
              id="deduct-description"
              placeholder="Reason for debit..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isDeducting}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
              disabled={isDeducting}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              variant="destructive"
              disabled={isDeducting || (!!amount && parseFloat(amount) > currentBalance)}
            >
              {isDeducting ? "Deducting..." : "Deduct Funds"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};