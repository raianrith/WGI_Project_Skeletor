"use client";

import { useAudience } from "@/lib/audience";
import { SalesEnablement } from "../components/sales-enablement";
import { TrackNote } from "../components/track-note";

export default function Page() {
  const { clientId, scope } = useAudience();
  if (scope !== "all" && clientId === "pq") return <SalesEnablement />;
  return <TrackNote name="Sales Enablement" />;
}
