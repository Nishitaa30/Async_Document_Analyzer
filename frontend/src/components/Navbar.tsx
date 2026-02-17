"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";

export function Navbar() {
  const { isAuthenticated, logout } = useAuth();

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore - still logout client-side
    }
    logout();
  };

  return (
    <nav>
      <Link href={isAuthenticated ? "/dashboard" : "/login"}>
        Doc Analyzer
      </Link>
      {isAuthenticated && <button onClick={handleLogout}>Logout</button>}
    </nav>
  );
}
