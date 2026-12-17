"use client";

import { useAudience } from "@/lib/audience";
import { LeadConversion } from "../components/lead-conversion";
import { TrackNote } from "../components/track-note";

export default function Page() {
  const { client, clientId, scope } = useAudience();
  if (scope !== "all" && clientId === "pq" && !client.standIn) return <LeadConversion />;
  return <TrackNote name="Lead Conversion & Nurturing" />;
}
