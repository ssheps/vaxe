import type { ComponentType } from "react";
import dynamic from "next/dynamic";
import type { Drawn } from "../places";

/** A guest loads only the scene of this hour. Without it the empty place stays. */
export const later = (
  load: () => Promise<{ default: Drawn }>,
): ComponentType<{ left: number }> =>
  dynamic(() => load().catch(() => ({ default: () => null })), { ssr: false });
