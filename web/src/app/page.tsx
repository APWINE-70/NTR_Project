"use client";

import React, { useState } from "react";
import { LoginGate } from "@/components/LoginGate";
import { DashboardApp } from "@/components/DashboardApp";

export default function HomePage() {
  const [authenticated, setAuthenticated] = useState(false);

  if (!authenticated) {
    return <LoginGate onAuthenticated={() => setAuthenticated(true)} />;
  }

  return <DashboardApp onLogout={() => setAuthenticated(false)} />;
}
