import React, { useState, useEffect } from "react";
import { Settings, Check, X, Edit2, Loader2 } from "lucide-react";
import { useAdminSettingsMutation } from "../helpers/useAdminSettingsMutation";
import { OutputType as SettingsType } from "../endpoints/admin/settings_GET.schema";
import { AllowedSettingsKeys } from "../endpoints/admin/settings/update_POST.schema";
import { Input } from "./Input";
import { Button } from "./Button";
import styles from "./AdminSystemSettings.module.css";

type SettingKey = typeof AllowedSettingsKeys[number];

interface SettingFieldProps {
  label: string;
  description: string;
  value: number;
  settingKey: SettingKey;
  type: "currency" | "percentage" | "seconds";
}

const SettingField = ({
  label,
  description,
  value,
  settingKey,
  type,
}: SettingFieldProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState<string>(value.toString());
  const mutation = useAdminSettingsMutation();

  // Reset edit value when the prop value changes (e.g. after successful save)
  useEffect(() => {
    setEditValue(value.toString());
  }, [value]);

  const handleSave = () => {
    const numValue = parseFloat(editValue);
    if (isNaN(numValue) || numValue < 0) {
      // Basic validation handled by UI constraints usually, but good to have check
      return;
    }

    mutation.mutate(
      {
        settingKey,
        settingValue: editValue,
      },
      {
        onSuccess: () => {
          setIsEditing(false);
        },
      }
    );
  };

  const handleCancel = () => {
    setEditValue(value.toString());
    setIsEditing(false);
  };

  const formatValue = (val: number) => {
    if (type === "currency") return `₹${val}`;
    if (type === "percentage") return `${val}%`;
    if (type === "seconds") return `${val}s`;
    return val;
  };

  return (
    <div className={styles.fieldRow}>
      <div className={styles.fieldInfo}>
        <div className={styles.fieldLabel}>{label}</div>
        <div className={styles.fieldDescription}>{description}</div>
      </div>

      <div className={styles.fieldAction}>
        {isEditing ? (
          <div className={styles.editContainer}>
            <div className={styles.inputWrapper}>
              {type === "currency" && <span className={styles.inputPrefix}>₹</span>}
              <Input
                type="number"
                min="0"
                step={type === "percentage" ? "0.1" : "1"}
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                className={styles.input}
                autoFocus
              />
              {type === "percentage" && <span className={styles.inputSuffix}>%</span>}
              {type === "seconds" && <span className={styles.inputSuffix}>s</span>}
            </div>
            <div className={styles.editButtons}>
              <Button
                size="icon-sm"
                variant="primary"
                onClick={handleSave}
                disabled={mutation.isPending}
                title="Save"
              >
                {mutation.isPending ? <Loader2 className={styles.spin} /> : <Check />}
              </Button>
              <Button
                size="icon-sm"
                variant="ghost"
                onClick={handleCancel}
                disabled={mutation.isPending}
                title="Cancel"
              >
                <X />
              </Button>
            </div>
          </div>
        ) : (
          <button 
            className={styles.displayValueBtn} 
            onClick={() => setIsEditing(true)}
            title="Click to edit"
          >
            <span className={styles.valueText}>{formatValue(value)}</span>
            <Edit2 size={14} className={styles.editIcon} />
          </button>
        )}
      </div>
    </div>
  );
};

interface AdminSystemSettingsProps {
  settings: SettingsType | undefined;
  isLoading: boolean;
}

export const AdminSystemSettings = ({ settings, isLoading }: AdminSystemSettingsProps) => {
  if (isLoading || !settings) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <div className={styles.headerIcon}>
            <Settings size={24} />
          </div>
          <h2 className={styles.title}>System Settings</h2>
        </div>
        <div className={styles.loadingState}>Loading settings...</div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerIcon}>
          <Settings size={24} />
        </div>
        <div className={styles.headerContent}>
          <h2 className={styles.title}>System Settings</h2>
          <p className={styles.subtitle}>Configure global parameters for the platform.</p>
        </div>
      </div>

      <div className={styles.fieldsGrid}>
        <SettingField
          label="Minimum Wallet Balance"
          description="Minimum amount a driver/owner must maintain in their wallet to accept duties."
          value={settings.minWalletBalance}
          settingKey="min_wallet_balance"
          type="currency"
        />

        <SettingField
          label="Commission Rate"
          description="Percentage of the duty amount taken as platform fee."
          value={settings.commissionRate}
          settingKey="commission_rate"
          type="percentage"
        />

        <SettingField
          label="Cancellation Charge"
          description="Fixed fee charged when a driver cancels an accepted duty."
          value={settings.cancellationCharge}
          settingKey="cancellation_charge"
          type="currency"
        />

        <SettingField
          label="Duty Visibility Timer"
          description="How long (seconds) a local duty is visible to each driver before it disappears."
          value={settings.dutyVisibilitySeconds}
          settingKey="duty_visibility_seconds"
          type="seconds"
        />

        <SettingField
          label="Duty Cooldown Timer"
          description="Cooldown (seconds) before a duty reappears if no driver made an offer."
          value={settings.dutyCooldownSeconds}
          settingKey="duty_cooldown_seconds"
          type="seconds"
        />
      </div>
    </div>
  );
};