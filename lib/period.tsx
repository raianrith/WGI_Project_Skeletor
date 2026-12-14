"use client";

import { createContext, useContext, useMemo, useState } from "react";
import type { WindowId } from "./history";

type PeriodValue = {
  window: WindowId;
  setWindow: (window: WindowId) => void;
};

const PeriodContext = createContext<PeriodValue | null>(null);

export function PeriodProvider({ children }: { children: React.ReactNode }) {
  const [window, setWindow] = useState<WindowId>("week");
  const value = useMemo(() => ({ window, setWindow }), [window]);
  return <PeriodContext.Provider value={value}>{children}</PeriodContext.Provider>;
}

export function usePeriod() {
  const value = useContext(PeriodContext);
  if (!value) throw new Error("usePeriod must be used inside the shell");
  return value;
}
