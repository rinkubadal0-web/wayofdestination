import React from "react";
import { useAppMode } from "../helpers/useAppMode";
import { UserHomeDashboard } from "../components/UserHomeDashboard";
import { DriverHomeDashboard } from "../components/DriverHomeDashboard";

export default function DashboardPage() {
  const { isUserMode } = useAppMode();

  if (isUserMode) {
    return <UserHomeDashboard />;
  }

  return <DriverHomeDashboard />;
}