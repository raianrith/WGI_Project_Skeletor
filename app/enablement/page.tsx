"use client";

import { useAudience } from "@/lib/audience";
import { SalesEnablement } from "../components/sales-enablement";
import { TrackNote } from "../components/track-note";

export default function Page() {
  const { client, clientId, scope } = useAudience();
  if (scope !== "all" && clientId === "pq" && !client.standIn) return <SalesEnablement />;
  return <TrackNote name="Sales Enablement" />;
}
