"use client";

import { useEffect, useState } from "react";
import { useAudience } from "@/lib/audience";
import type { WebsiteData } from "@/lib/website";
import { Website } from "../components/sections";
import { WebsiteView } from "../components/website-view";

type Load = { clientId: string; data: WebsiteData | null };

export default function Page() {
  const { clientId, scope } = useAudience();
  const live = scope !== "all";
  const [load, setLoad] = useState<Load | null>(null);

  useEffect(() => {
    if (!live) return;
    let current = true;
    fetch(`/api/website?client=${clientId}`)
      .then((response) => (response.ok ? (response.json() as Promise<WebsiteData>) : null))
      .catch(() => null)
      .then((data) => {
        if (current) setLoad({ clientId, data });
      });
    return () => {
      current = false;
    };
  }, [live, clientId]);

  if (!live) return <Website />;
  if (!load || load.clientId !== clientId) return <p className="lede">Loading.</p>;
  if (!load.data) return <Website />;
  return <WebsiteView data={load.data} />;
}
