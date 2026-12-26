"use client";
import dynamic from "next/dynamic";

/**
 * Asks for the panel only when it is on the page.
 * Imported by a server component directly, its code would go to every guest.
 */
export const DebugLoader = dynamic(() =>
  import("./debug-panel").then((m) => m.DebugPanel),
);
