import React from "react";
import { Link } from "react-router-dom";
import { Shield, Car } from "lucide-react";
import { Button } from "./Button";
import { useAuth } from "../helpers/useAuth";
import { Avatar, AvatarFallback, AvatarImage } from "./Avatar";
import { DashboardMenuSheet } from "./DashboardMenuSheet";
import styles from "./LayoutHeader.module.css";

export const LayoutHeader = () => {
  const { authState } = useAuth();

  return (
    <header className={styles.header}>
      <div className={styles.headerContent}>
        {authState.type === "authenticated" ? (
          <div className={styles.leftNav}>
            <DashboardMenuSheet />
            <Link to="/profile" className={styles.profileLink}>
              <Avatar>
                <AvatarImage
                  src={authState.user.avatarUrl ?? undefined}
                  alt={authState.user.displayName}
                />
                <AvatarFallback>
                  {authState.user.displayName.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className={styles.profileName}>{authState.user.displayName}</span>
            </Link>
          </div>
        ) : (
          <Link to="/" className={styles.logo}>
            <Car size={28} />
            REACH CAB
          </Link>
        )}

        <div className={styles.nav}>
          {authState.type === "authenticated" &&
            authState.user.role === "admin" && (
              <Button asChild variant="ghost" size="lg">
                <Link to="/admin">
                  <Shield size={20} />
                  Admin
                </Link>
              </Button>
            )}

          {authState.type === "unauthenticated" && (
            <Button asChild variant="ghost" size="lg">
              <Link to="/login">Login</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
};