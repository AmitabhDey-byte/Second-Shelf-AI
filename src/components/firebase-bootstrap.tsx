"use client";

import { useEffect } from "react";
import { startAnalytics } from "@/lib/firebase";

export function FirebaseBootstrap() {
  useEffect(() => {
    void startAnalytics();
  }, []);

  return null;
}
