import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Users, ShieldCheck, Plus, Check, Loader2, Copy } from "lucide-react";
import { toast } from "sonner";

import { Button } from "./Button";
import { Input } from "./Input";
import { Badge } from "./Badge";
import { Skeleton } from "./Skeleton";
import { useOtpList, useGenerateOtp, useVerifyOtp } from "../helpers/useDutyOtp";
import styles from "./DutyOtpSection.module.css";

// ----------------------------------------------------------------------
// Types & Schemas
// ----------------------------------------------------------------------

interface DutyOtpSectionProps {
  dutyId: number;
  totalSeats: number;
  bookedSeats: number;
  isPoster: boolean;
  isDriver: boolean;
  dutyStatus: string;
}

const addPassengerSchema = z.object({
  passengerName: z.string().min(1, "Name is required"),
  passengerPhone: z.string().optional(),
  stopOrder: z.coerce.number().optional(),
});

type AddPassengerFormValues = z.infer<typeof addPassengerSchema>;

const verifyOtpSchema = z.object({
  otpCode: z.string().length(6, "OTP must be 6 digits"),
});

type VerifyOtpFormValues = z.infer<typeof verifyOtpSchema>;

// ----------------------------------------------------------------------
// Component
// ----------------------------------------------------------------------

export const DutyOtpSection: React.FC<DutyOtpSectionProps> = ({
  dutyId,
  totalSeats,
  bookedSeats,
  isPoster,
  isDriver,
  dutyStatus,
}) => {
  // 1. Hooks
  const { data: otps, isLoading: isLoadingOtps } = useOtpList(
    dutyId,
    isPoster || isDriver
  );

  const generateOtpMutation = useGenerateOtp();
  const verifyOtpMutation = useVerifyOtp();

  // 2. Form Setup
  const addPassengerForm = useForm<AddPassengerFormValues>({
    resolver: zodResolver(addPassengerSchema),
    defaultValues: {
      passengerName: "",
      passengerPhone: "",
    },
  });

  const verifyOtpForm = useForm<VerifyOtpFormValues>({
    resolver: zodResolver(verifyOtpSchema),
    defaultValues: {
      otpCode: "",
    },
  });

  // 3. Handlers
  const handleAddPassenger = (values: AddPassengerFormValues) => {
    generateOtpMutation.mutate(
      {
        dutyId,
        passengerName: values.passengerName,
        passengerPhone: values.passengerPhone || undefined,
        stopOrder: values.stopOrder || undefined,
      },
      {
        onSuccess: (data) => {
          toast.success(`Passenger added! OTP: ${data.otpCode}`);
          addPassengerForm.reset();
        },
        onError: (error) => {
          toast.error(error.message);
        },
      }
    );
  };

  const handleVerifyOtp = (values: VerifyOtpFormValues) => {
    verifyOtpMutation.mutate(
      {
        dutyId,
        otpCode: values.otpCode,
      },
      {
        onSuccess: (data) => {
          toast.success(`OTP Verified for ${data.passengerName}!`);
          verifyOtpForm.reset();
        },
        onError: (error) => {
          toast.error(error.message);
        },
      }
    );
  };

  const handleCopyOtp = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success("OTP copied to clipboard");
  };

  // 4. Permission Checks
  const canManagePassengers =
    (isPoster || isDriver) &&
    (dutyStatus === "accepted" || dutyStatus === "on_way");
  
  // Can only verify if you are the driver and the trip is actually happening (on_way or accepted)
  // Spec says: "If isDriver AND status is 'on_way'" for showing the verify section specifically
  // However, usually verification happens when picking up, which might be during 'accepted' transitioning to 'on_way'
  // But sticking to strict requirements: "If isDriver AND status is 'on_way'"
  const canVerifyOtp = isDriver && dutyStatus === "on_way";

  const isFull = bookedSeats >= totalSeats;
  const progressPercent = Math.min((bookedSeats / totalSeats) * 100, 100);

  // If user doesn't have permission to see this section at all (not poster or driver), return null
  if (!isPoster && !isDriver) return null;

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.titleWrapper}>
          <Users className={styles.headerIcon} size={20} />
          <h3 className={styles.title}>Passengers & OTP</h3>
        </div>
        <Badge variant={isFull ? "destructive" : "success"}>
          {isFull ? "Full" : "Available"}
        </Badge>
      </div>

      {/* Seats Progress */}
      <div className={styles.seatsSection}>
        <div className={styles.seatsLabel}>
          <span>Seat Occupancy</span>
          <span className={styles.seatsCount}>
            {bookedSeats}/{totalSeats}
          </span>
        </div>
        <div className={styles.progressBarBg}>
          <div
            className={styles.progressBarFill}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Verify OTP Section (Driver Only, On Way) */}
      {canVerifyOtp && (
        <div className={styles.verifySection}>
          <h4 className={styles.sectionTitle}>
            <ShieldCheck size={16} /> Verify Passenger
          </h4>
          <form
            onSubmit={verifyOtpForm.handleSubmit(handleVerifyOtp)}
            className={styles.verifyForm}
          >
            <div className={styles.inputGroup}>
              <Input
                placeholder="Enter 6-digit OTP"
                maxLength={6}
                {...verifyOtpForm.register("otpCode")}
                className={styles.otpInput}
                disabled={verifyOtpMutation.isPending}
              />
              {verifyOtpForm.formState.errors.otpCode && (
                <span className={styles.errorText}>
                  {verifyOtpForm.formState.errors.otpCode.message}
                </span>
              )}
            </div>
            <Button
              type="submit"
              disabled={verifyOtpMutation.isPending}
              className={styles.verifyButton}
            >
              {verifyOtpMutation.isPending ? (
                <Loader2 className="animate-spin" size={16} />
              ) : (
                "Verify"
              )}
            </Button>
          </form>
        </div>
      )}

      {/* Add Passenger Form */}
      {canManagePassengers && !isFull && (
        <div className={styles.addSection}>
          <h4 className={styles.sectionTitle}>
            <Plus size={16} /> Add Passenger
          </h4>
          <form
            onSubmit={addPassengerForm.handleSubmit(handleAddPassenger)}
            className={styles.addForm}
          >
            <div className={styles.formGrid}>
              <div className={styles.inputWrapper}>
                <Input
                  placeholder="Passenger Name"
                  {...addPassengerForm.register("passengerName")}
                  disabled={generateOtpMutation.isPending}
                />
                {addPassengerForm.formState.errors.passengerName && (
                  <span className={styles.errorText}>
                    {addPassengerForm.formState.errors.passengerName.message}
                  </span>
                )}
              </div>
              <Input
                placeholder="Phone (Optional)"
                {...addPassengerForm.register("passengerPhone")}
                disabled={generateOtpMutation.isPending}
              />
              <Input
                type="number"
                placeholder="Stop #"
                className={styles.smallInput}
                {...addPassengerForm.register("stopOrder")}
                disabled={generateOtpMutation.isPending}
              />
              <Button
                type="submit"
                disabled={generateOtpMutation.isPending}
                className={styles.addButton}
              >
                {generateOtpMutation.isPending ? (
                  <Loader2 className="animate-spin" size={16} />
                ) : (
                  <Plus size={16} />
                )}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* OTP List */}
      <div className={styles.listSection}>
        {isLoadingOtps ? (
          <div className={styles.loadingState}>
            <Skeleton className={styles.skeletonRow} />
            <Skeleton className={styles.skeletonRow} />
            <Skeleton className={styles.skeletonRow} />
          </div>
        ) : otps && otps.length > 0 ? (
          <div className={styles.list}>
            {otps.map((otp) => (
              <div
                key={otp.id}
                className={`${styles.otpCard} ${
                  otp.isVerified ? styles.verifiedCard : ""
                }`}
              >
                <div className={styles.otpInfo}>
                  <div className={styles.passengerRow}>
                    <span className={styles.passengerName}>
                      {otp.passengerName}
                    </span>
                    {otp.stopOrder && (
                      <Badge variant="outline" className={styles.stopBadge}>
                        Stop {otp.stopOrder}
                      </Badge>
                    )}
                  </div>
                  {otp.passengerPhone && (
                    <span className={styles.passengerPhone}>
                      {otp.passengerPhone}
                    </span>
                  )}
                </div>

                <div className={styles.otpCodeSection}>
                  {otp.isVerified ? (
                    <div className={styles.verifiedStatus}>
                      <Check size={16} />
                      <span>Verified</span>
                    </div>
                  ) : (
                    <div
                      className={styles.otpCodeWrapper}
                      onClick={() => handleCopyOtp(otp.otpCode)}
                      title="Click to copy"
                    >
                      <code className={styles.otpCode}>{otp.otpCode}</code>
                      <Copy size={12} className={styles.copyIcon} />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className={styles.emptyState}>
            <p>No passengers added yet</p>
          </div>
        )}
      </div>
    </div>
  );
};