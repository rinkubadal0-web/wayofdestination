import React from "react";
import { FormItem, FormLabel, FormControl, FormMessage } from "./Form";
import { Input } from "./Input";
import { DutyFormValues } from "../helpers/dutyFormSchema";
import styles from "./DutyFinancialsSection.module.css";

interface DutyFinancialsSectionProps {
  values: DutyFormValues;
  setValues: React.Dispatch<React.SetStateAction<DutyFormValues>>;
  className?: string;
}

export function DutyFinancialsSection({
  values,
  setValues,
  className,
}: DutyFinancialsSectionProps) {
  const totalAmount = values.totalAmount ?? 0;
  const driverEarn = values.driverEarn ?? 0;
  const commission = totalAmount && driverEarn ? totalAmount - driverEarn : 0;

  return (
    <div className={`${styles.section} ${className || ""}`}>
      <h3 className={styles.sectionTitle}>Financials</h3>
      <div className={styles.row}>
        <FormItem name="totalAmount" className={styles.flex1}>
          <FormLabel>Total Collection</FormLabel>
          <FormControl>
            <Input
              type="number"
              placeholder="₹0.00"
              value={values.totalAmount ?? ""}
              onChange={(e) =>
                setValues((prev) => ({
                  ...prev,
                  totalAmount: e.target.value
                    ? parseFloat(e.target.value)
                    : undefined,
                }))
              }
            />
          </FormControl>
          <FormMessage />
        </FormItem>

        <FormItem name="driverEarn" className={styles.flex1}>
          <FormLabel>Driver Earn</FormLabel>
          <FormControl>
            <Input
              type="number"
              placeholder="₹0.00"
              value={values.driverEarn ?? ""}
              onChange={(e) =>
                setValues((prev) => ({
                  ...prev,
                  driverEarn: e.target.value
                    ? parseFloat(e.target.value)
                    : undefined,
                }))
              }
            />
          </FormControl>
          <FormMessage />
        </FormItem>

        <div className={styles.flex1}>
          <div className={styles.commissionBox}>
            <span className={styles.commissionLabel}>Commission</span>
            <span
              className={`${styles.commissionValue} ${
                commission < 0 ? styles.negative : ""
              }`}
            >
              ₹{commission.toFixed(2)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}