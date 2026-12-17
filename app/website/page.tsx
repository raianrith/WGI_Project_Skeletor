"use client";

import { useAudience } from "@/lib/audience";
import { Website } from "../components/sections";
import { WebsiteView } from "../components/website-view";

export default function Page() {
  const { client, clientId, scope } = useAudience();
  if (scope !== "all" && clientId === "pq" && !client.standIn) return <WebsiteView />;
  return <Website />;
}
