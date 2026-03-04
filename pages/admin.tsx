import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../helpers/useAuth";
import { useQuery } from "@tanstack/react-query";
import { getAdminUsersList } from "../endpoints/admin/users/list_GET.schema";
import { getAdminSettings } from "../endpoints/admin/settings_GET.schema";
import { 
  Users, 
  Car, 
  Wallet, 
  AlertCircle, 
  ChevronRight, 
  ShieldCheck,
  Activity,
  CreditCard,
  Layers,
  FileText
} from "lucide-react";
import { Skeleton } from "../components/Skeleton";
import { Button } from "../components/Button";
import { AdminSystemSettings } from "../components/AdminSystemSettings";
import { Helmet } from "react-helmet";
import styles from "./admin.module.css";

export default function AdminDashboard() {
  const { authState, logout } = useAuth();
  
  // Fetch pending users for the alert stat
  const { data: pendingUsersData, isFetching: isLoadingPending } = useQuery({
    queryKey: ["admin", "users", "list", { page: 1, pageSize: 1, approvalStatus: "pending" }],
    queryFn: () => getAdminUsersList({ page: 1, pageSize: 1, approvalStatus: "pending" }),
    placeholderData: (prev) => prev,
  });

  // Fetch total users for the general stat
  const { data: allUsersData, isFetching: isLoadingTotal } = useQuery({
    queryKey: ["admin", "users", "list", { page: 1, pageSize: 1 }],
    queryFn: () => getAdminUsersList({ page: 1, pageSize: 1 }),
    placeholderData: (prev) => prev,
  });

  // Fetch settings for the wallet stat
  const { data: settingsData, isFetching: isLoadingSettings } = useQuery({
    queryKey: ["admin", "settings"],
    queryFn: () => getAdminSettings({}),
    placeholderData: (prev) => prev,
  });

  const userDisplayName = authState.type === "authenticated" ? authState.user.displayName : "Admin";

  return (
    <div className={styles.container}>
      <Helmet>
        <title>Admin Dashboard | REACH CAB</title>
      </Helmet>

      <header className={styles.header}>
        <div className={styles.welcomeSection}>
          <h1 className={styles.title}>Command Center</h1>
          <p className={styles.subtitle}>
            Welcome back, <span className={styles.adminName}>{userDisplayName}</span>. System is operational.
          </p>
        </div>
        <Button variant="outline" onClick={() => logout()} className={styles.logoutButton}>
          End Session
        </Button>
      </header>

      <section className={styles.statsGrid}>
        {/* Pending Approvals Card */}
        <div className={`${styles.statCard} ${pendingUsersData?.total ? styles.hasPending : ''}`}>
          <div className={styles.statHeader}>
            <span className={styles.statLabel}>Pending Approvals</span>
            <AlertCircle className={styles.statIcon} size={20} />
          </div>
          <div className={styles.statValue}>
            {isLoadingPending ? (
              <Skeleton className={styles.valueSkeleton} />
            ) : (
              pendingUsersData?.total || 0
            )}
          </div>
          <div className={styles.statFooter}>
            {isLoadingPending ? (
              <Skeleton className={styles.textSkeleton} />
            ) : (
              pendingUsersData?.total && pendingUsersData.total > 0 
                ? "Action required immediately" 
                : "All caught up"
            )}
          </div>
        </div>

        {/* Total Users Card */}
        <div className={styles.statCard}>
          <div className={styles.statHeader}>
            <span className={styles.statLabel}>Total Personnel</span>
            <Users className={styles.statIcon} size={20} />
          </div>
          <div className={styles.statValue}>
            {isLoadingTotal ? (
              <Skeleton className={styles.valueSkeleton} />
            ) : (
              allUsersData?.total || 0
            )}
          </div>
          <div className={styles.statFooter}>
            Registered drivers & owners
          </div>
        </div>

        {/* System Settings Card */}
        <div className={styles.statCard}>
          <div className={styles.statHeader}>
            <span className={styles.statLabel}>Min. Wallet Balance</span>
            <Wallet className={styles.statIcon} size={20} />
          </div>
          <div className={styles.statValue}>
            {isLoadingSettings ? (
              <Skeleton className={styles.valueSkeleton} />
            ) : (
              <span className={styles.currency}>₹{settingsData?.minWalletBalance ?? "---"}</span>
            )}
          </div>
          <div className={styles.statFooter}>
            Global threshold
          </div>
        </div>

        {/* System Status Card (Static for visual balance) */}
        <div className={styles.statCard}>
          <div className={styles.statHeader}>
            <span className={styles.statLabel}>System Status</span>
            <Activity className={styles.statIcon} size={20} />
          </div>
          <div className={styles.statValue}>
            <span className={styles.statusOk}>ONLINE</span>
          </div>
          <div className={styles.statFooter}>
            All services operational
          </div>
        </div>
      </section>

      <h2 className={styles.sectionTitle}>Quick Actions</h2>
      
      <div className={styles.actionsGrid}>
        <Link to="/admin/users" className={styles.actionCard}>
          <div className={styles.actionIconWrapper}>
            <ShieldCheck size={24} />
          </div>
          <div className={styles.actionContent}>
            <h3 className={styles.actionTitle}>Manage Users</h3>
            <p className={styles.actionDesc}>Approve new registrations, view user details, and manage permissions.</p>
          </div>
          <ChevronRight className={styles.actionArrow} />
        </Link>

        <Link to="/admin/car-types" className={styles.actionCard}>
          <div className={styles.actionIconWrapper}>
            <Car size={24} />
          </div>
          <div className={styles.actionContent}>
            <h3 className={styles.actionTitle}>Manage Car Types</h3>
            <p className={styles.actionDesc}>Add or remove vehicle categories available for duties.</p>
          </div>
          <ChevronRight className={styles.actionArrow} />
        </Link>

        <Link to="/admin/subscription-plans" className={styles.actionCard}>
          <div className={styles.actionIconWrapper}>
            <CreditCard size={24} />
          </div>
          <div className={styles.actionContent}>
            <h3 className={styles.actionTitle}>Manage Subscription Plans</h3>
            <p className={styles.actionDesc}>Configure subscription plans, pricing, and activation for driver access.</p>
          </div>
          <ChevronRight className={styles.actionArrow} />
        </Link>

        <Link to="/admin/service-categories" className={styles.actionCard}>
          <div className={styles.actionIconWrapper}>
            <Layers size={24} />
          </div>
          <div className={styles.actionContent}>
            <h3 className={styles.actionTitle}>Manage Service Categories</h3>
            <p className={styles.actionDesc}>Manage service types like Outstation, Moto, Auto, Freight and their vehicle assignments.</p>
          </div>
          <ChevronRight className={styles.actionArrow} />
        </Link>

        <Link to="/admin/document-types" className={styles.actionCard}>
          <div className={styles.actionIconWrapper}>
            <FileText size={24} />
          </div>
          <div className={styles.actionContent}>
            <h3 className={styles.actionTitle}>Manage Document Types</h3>
            <p className={styles.actionDesc}>Configure required documents for driver registration and approval.</p>
          </div>
          <ChevronRight className={styles.actionArrow} />
        </Link>
      </div>

      <AdminSystemSettings settings={settingsData} isLoading={isLoadingSettings} />
    </div>
  );
}