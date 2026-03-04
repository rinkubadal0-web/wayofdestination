import React from "react";
import { LayoutHeader } from "./LayoutHeader";
import styles from "./Layout.module.css";

export const Layout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className={styles.container}>
      <LayoutHeader />
      <main className={styles.main}>{children}</main>
    </div>
  );
};