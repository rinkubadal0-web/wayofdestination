import React from "react";
import { Car, User as UserIcon } from "lucide-react";
import { useAppMode } from "../helpers/useAppMode";
import styles from "./ModeSwitchBanner.module.css";

interface ModeSwitchBannerProps {
  className?: string;
}

export const ModeSwitchBanner: React.FC<ModeSwitchBannerProps> = ({ className }) => {
  const { mode, setMode } = useAppMode();

  return (
    <div className={`${styles.banner} ${className || ""}`}>
      <button
        type="button"
        className={`${styles.option} ${mode === "driver" ? styles.active : ""}`}
        onClick={() => setMode("driver")}
        aria-pressed={mode === "driver"}
      >
        <Car size={16} />
        <span>Driver</span>
      </button>
      <button
        type="button"
        className={`${styles.option} ${mode === "user" ? styles.active : ""}`}
        onClick={() => setMode("user")}
        aria-pressed={mode === "user"}
      >
        <UserIcon size={16} />
        <span>User</span>
      </button>
    </div>
  );
};