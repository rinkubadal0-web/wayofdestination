import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Menu,
  LogOut,
  Car,
  ShieldAlert,
  Globe,
  Bell,
  Settings,
  MessageSquare,
  ChevronRight,
  Star,
  CarFront,
  Clock,
  Package,
  Truck,
  ShieldCheck,
  Info,
  FileText,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../helpers/useAuth";
import { useAppMode } from "../helpers/useAppMode";
import { Button } from "./Button";
import { WalletBalanceDisplay } from "./WalletBalanceDisplay";
import { Separator } from "./Separator";
import { Avatar, AvatarFallback, AvatarImage } from "./Avatar";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./Sheet";
import styles from "./DashboardMenuSheet.module.css";

export const DashboardMenuSheet = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { authState, logout } = useAuth();
  const { mode, setMode } = useAppMode();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      setOpen(false);
      toast.success("Logged out successfully");
      navigate("/login");
    } catch (error) {
      toast.error("Failed to logout");
    }
  };

  const handleNavigate = (path: string) => {
    navigate(path);
    setOpen(false);
  };

  const handleComingSoon = () => {
    toast.info("Coming soon");
  };

  const user = authState.type === "authenticated" ? authState.user : null;
  const isAdmin = user?.role === "admin";

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon-md" aria-label="Open menu">
          <Menu size={24} />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className={styles.sheetContent}>
        {mode === "driver" && (
          <SheetHeader className={styles.header}>
            <div className={styles.brand}>
              <Car size={24} className={styles.brandIcon} />
              <SheetTitle className={styles.brandTitle}>REACH CAB</SheetTitle>
            </div>
          </SheetHeader>
        )}

        <div className={styles.content}>
          {/* Driver Mode Profile */}
          {user && mode === "driver" && (
            <>
              <div
                className={styles.profileSection}
                onClick={() => handleNavigate("/profile")}
                role="button"
                tabIndex={0}
              >
                <Avatar className={styles.avatar}>
                  {user.avatarUrl && (
                    <AvatarImage src={user.avatarUrl} alt={user.displayName} />
                  )}
                  <AvatarFallback>
                    {user.displayName.substring(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className={styles.profileInfo}>
                  <span className={styles.profileName}>{user.displayName}</span>
                  <span className={styles.profileRole}>View Profile</span>
                </div>
              </div>
              <Separator className={styles.separator} />
            </>
          )}

          {/* User Mode Profile */}
          {user && mode === "user" && (
            <>
              <div
                className={styles.userModeProfileSection}
                onClick={() => handleNavigate("/profile")}
                role="button"
                tabIndex={0}
              >
                <Avatar className={styles.userModeAvatar}>
                  {user.avatarUrl && (
                    <AvatarImage src={user.avatarUrl} alt={user.displayName} />
                  )}
                  <AvatarFallback>
                    {user.displayName.substring(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className={styles.userModeProfileInfo}>
                  <div className={styles.userModeNameRow}>
                    <span className={styles.userModeName}>{user.displayName}</span>
                    <ChevronRight size={20} className={styles.chevronIcon} />
                  </div>
                  <div className={styles.ratingBadge}>
                    <Star size={14} className={styles.starIcon} fill="currentColor" />
                    <span>4.8 (2)</span>
                  </div>
                </div>
              </div>
              <Separator className={styles.separator} />
            </>
          )}

          <nav className={styles.navigation}>
            {mode === "driver" ? (
              <>
                {/* City */}
                <button
                  className={`${styles.menuItem} ${
                    location.pathname === "/" ? styles.active : ""
                  }`}
                  onClick={() => handleNavigate("/")}
                >
                  <CarFront size={20} />
                  <span>City</span>
                </button>

                {/* Wallet */}
                <div className={`${styles.menuItem} ${styles.walletMenuItem}`}>
                  <Wallet size={20} />
                  <span>Wallet</span>
                  <div className={styles.walletBalanceInline}>
                    <WalletBalanceDisplay showWarning className={styles.inlineWalletDisplay} />
                  </div>
                </div>

                {/* Outstation */}
                <button
                  className={styles.menuItem}
                  onClick={() => handleNavigate("/")}
                >
                  <Globe size={20} />
                  <span>Outstation</span>
                </button>

                {/* Freight */}
                <button
                  className={styles.menuItem}
                  onClick={handleComingSoon}
                >
                  <Truck size={20} />
                  <span>Freight</span>
                </button>

                {/* Notifications */}
                <button
                  className={styles.menuItem}
                  onClick={handleComingSoon}
                >
                  <Bell size={20} />
                  <span>Notifications</span>
                </button>

                {/* Safety */}
                <button
                  className={styles.menuItem}
                  onClick={handleComingSoon}
                >
                  <ShieldCheck size={20} />
                  <span>Safety</span>
                </button>

                {/* Settings */}
                <button
                  className={`${styles.menuItem} ${
                    location.pathname === "/profile" ? styles.active : ""
                  }`}
                  onClick={() => handleNavigate("/profile")}
                >
                  <Settings size={20} />
                  <span>Settings</span>
                </button>

                {/* Help */}
                <button
                  className={styles.menuItem}
                  onClick={handleComingSoon}
                >
                  <Info size={20} />
                  <span>Help</span>
                </button>

                {/* Support */}
                <button
                  className={styles.menuItem}
                  onClick={handleComingSoon}
                >
                  <MessageSquare size={20} />
                  <span>Support</span>
                </button>

                {/* Online Registration */}
                <button
                  className={styles.menuItem}
                  onClick={handleComingSoon}
                >
                  <FileText size={20} />
                  <span>Online registration</span>
                </button>

                {/* Admin Panel (admin only) */}
                {isAdmin && (
                  <button
                    className={`${styles.menuItem} ${
                      location.pathname.startsWith("/admin") ? styles.active : ""
                    }`}
                    onClick={() => handleNavigate("/admin")}
                  >
                    <ShieldAlert size={20} />
                    <span>Admin Panel</span>
                  </button>
                )}

                {/* Passenger Mode Button */}
                <div className={styles.passengerModeBtnContainer}>
                  <button
                    className={styles.passengerModeBtn}
                    onClick={() => {
                      setMode("user");
                      setOpen(false);
                    }}
                  >
                    Passenger mode
                  </button>
                </div>
              </>
            ) : (
              <>
                <button
                  className={`${styles.userMenuItem} ${
                    location.pathname === "/" ? styles.active : ""
                  }`}
                  onClick={() => handleNavigate("/")}
                >
                  <CarFront size={22} className={styles.userMenuIcon} />
                  <span>City</span>
                </button>
                <button className={styles.userMenuItem} onClick={handleComingSoon}>
                  <Clock size={22} className={styles.userMenuIcon} />
                  <span>Request history</span>
                </button>
                <button className={styles.userMenuItem} onClick={handleComingSoon}>
                  <Package size={22} className={styles.userMenuIcon} />
                  <span>Couriers</span>
                </button>
                <button className={styles.userMenuItem} onClick={handleComingSoon}>
                  <Globe size={22} className={styles.userMenuIcon} />
                  <span>Outstation</span>
                </button>
                <button className={styles.userMenuItem} onClick={handleComingSoon}>
                  <Truck size={22} className={styles.userMenuIcon} />
                  <span>Freight</span>
                </button>
                <button className={styles.userMenuItem} onClick={handleComingSoon}>
                  <Bell size={22} className={styles.userMenuIcon} />
                  <span>Notifications</span>
                </button>
                <button className={styles.userMenuItem} onClick={handleComingSoon}>
                  <ShieldCheck size={22} className={styles.userMenuIcon} />
                  <span>Safety</span>
                </button>
                <button
                  className={`${styles.userMenuItem} ${
                    location.pathname === "/profile" ? styles.active : ""
                  }`}
                  onClick={() => handleNavigate("/profile")}
                >
                  <Settings size={22} className={styles.userMenuIcon} />
                  <span>Settings</span>
                </button>
                <button className={styles.userMenuItem} onClick={handleComingSoon}>
                  <Info size={22} className={styles.userMenuIcon} />
                  <span>Help</span>
                </button>
                <button className={styles.userMenuItem} onClick={handleComingSoon}>
                  <MessageSquare size={22} className={styles.userMenuIcon} />
                  <span>Support</span>
                </button>

                <div className={styles.driverModeBtnContainer}>
                  <button
                    className={styles.inDriveDriverModeBtn}
                    onClick={() => {
                      setMode("driver");
                      setOpen(false);
                    }}
                  >
                    Driver mode
                  </button>
                </div>
              </>
            )}
          </nav>

          <Separator className={styles.separator} />

          <div className={styles.footer}>
            <Button
              variant="destructive"
              className={styles.logoutButton}
              onClick={handleLogout}
            >
              <LogOut size={16} />
              Logout
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};