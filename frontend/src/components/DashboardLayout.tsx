"use client";

import { ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { Sidebar } from "./Sidebar";

export function DashboardLayout({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  const { logout } = useAuth();

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    logout();
  };

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <div className="dashboard-main">
        <div className="dashboard-topbar">
          <h2>{title}</h2>
          <div className="dashboard-topbar-right">
            <button className="logout-btn" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
        <div className="dashboard-content">{children}</div>
      </div>
    </div>
  );
}
