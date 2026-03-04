import React, { useState, useEffect } from "react";
import { User } from "../helpers/User";
import { useAdminAddFunds } from "../helpers/useAdminWallet";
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
import styles from "./AdminAddFundsDialog.module.css";

interface AdminAddFundsDialogProps {
  user: User | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const AdminAddFundsDialog = ({
  user,
  open,
  onOpenChange,
}: AdminAddFundsDialogProps) => {
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const { mutate: addFunds, isPending } = useAdminAddFunds();

  // Reset form when dialog opens/closes or user changes
  useEffect(() => {
    if (open) {
      setAmount("");
      setDescription("");
    }
  }, [open, user]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      toast.error("Please enter a valid positive amount");
      return;
    }

    addFunds(
      {
        userId: user.id,
        amount: numAmount,
        description: description || undefined,
      },
      {
        onSuccess: () => {
          onOpenChange(false);
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Funds to Wallet</DialogTitle>
          <DialogDescription>
            Add funds to <strong>{user?.displayName}</strong>'s wallet.
            <br />
            Current Balance:{" "}
            <span className={styles.currentBalance}>
              ₹{user?.walletBalance ?? 0}
            </span>
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <label htmlFor="amount" className={styles.label}>
              Amount (₹)
            </label>
            <Input
              id="amount"
              type="number"
              min="0.01"
              step="any"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={isPending}
              required
              autoFocus
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="description" className={styles.label}>
              Description (Optional)
            </label>
            <Input
              id="description"
              placeholder="Reason for credit..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isPending}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Adding..." : "Add Funds"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};