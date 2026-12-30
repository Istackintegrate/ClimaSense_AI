"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Counts a page view for the admin dashboard: a random browser id (no name, no IP) and the page. */
export function VisitBeacon() {
  const path = usePathname() ?? "/";
  useEffect(() => {
    if (path.startsWith("/admin")) return;
    let vid = "";
    try {
      vid = localStorage.getItem("cs.vid") ?? "";
      if (!vid) {
        vid = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
        localStorage.setItem("cs.vid", vid);
      }
    } catch {
      vid = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
    }
    fetch("/api/visit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ path, vid }), keepalive: true }).catch(() => {});
  }, [path]);
  return null;
}
