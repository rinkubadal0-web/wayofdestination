import React, { useState } from "react";
import { Navigation, List } from "lucide-react";
import { UserHomeDashboardRideTab } from "./UserHomeDashboardRideTab";
import { UserHomeDashboardOrdersTab } from "./UserHomeDashboardOrdersTab";
import { useAppMode } from "../helpers/useAppMode";
import styles from "./UserHomeDashboard.module.css";

type Tab = "ride" | "orders";

export const UserHomeDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>("ride");
  const { isUserMode } = useAppMode();

  // Safety check: this component is designed for User mode primarily
  if (!isUserMode) {
    return (
      <div className={styles.wrongModeMessage}>
        <p>This dashboard is only available in User mode.</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        {activeTab === "ride" && (
          <UserHomeDashboardRideTab onNavigateToOrders={() => setActiveTab("orders")} />
        )}
        {activeTab === "orders" && <UserHomeDashboardOrdersTab />}
      </div>

      <nav className={styles.bottomNav}>
        <button
          className={`${styles.navItem} ${activeTab === "ride" ? styles.active : ""}`}
          onClick={() => setActiveTab("ride")}
        >
          <Navigation size={24} />
          <span>Ride</span>
        </button>
        <button
          className={`${styles.navItem} ${activeTab === "orders" ? styles.active : ""}`}
          onClick={() => setActiveTab("orders")}
        >
          <List size={24} />
          <span>My orders</span>
        </button>
      </nav>
    </div>
  );
};