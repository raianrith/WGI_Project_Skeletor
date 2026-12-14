"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Portfolio } from "../components/portfolio";
import { useAudience } from "@/lib/audience";

export default function Page() {
  const { scope } = useAudience();
  const router = useRouter();
  useEffect(() => {
    if (scope !== "all") router.replace("/");
  }, [scope, router]);
  if (scope !== "all") return null;
  return <Portfolio />;
}
