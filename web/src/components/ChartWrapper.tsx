"use client";

import React, { useEffect, useState } from "react";

interface ChartWrapperProps {
  children: React.ReactNode;
  height?: number;
}

export function ChartWrapper({ children, height = 300 }: ChartWrapperProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div
        style={{ height }}
        className="w-full animate-pulse rounded-xl bg-slate-100 flex items-center justify-center text-sm text-slate-500"
      >
        กำลังเตรียมกราฟ...
      </div>
    );
  }

  return <div style={{ width: "100%", height }}>{children}</div>;
}
