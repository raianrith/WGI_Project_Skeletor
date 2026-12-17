"use client";

import { createContext, useContext, useState } from "react";
import { fileBounds } from "@/lib/file-bounds";
import { paidPlatformOrder, type PaidPlatformId } from "@/lib/paid";
import { catalog, chipLabel, clampDate, dataSpan, getComparisonRange, rangeLabel, type Grain, type Span } from "@/lib/spans";

type DashboardPeriod = {
  grain: Grain;
  chooseGrain: (grain: Grain) => void;
  current: Span;
  previous: Span;
  comparison: string;
  setPeriodId: (id: string) => void;
  periodFrom: string;
  periodTo: string;
  compareFrom: string;
  compareTo: string;
  setPeriodFrom: (value: string) => void;
  setPeriodTo: (value: string) => void;
  setCompareFrom: (value: string) => void;
  setCompareTo: (value: string) => void;
  platforms: PaidPlatformId[];
  setPlatforms: (ids: PaidPlatformId[]) => void;
};

const DashboardPeriodContext = createContext<DashboardPeriod | null>(null);

export function DashboardPeriodProvider({ children }: { children: React.ReactNode }) {
  const [grain, setGrain] = useState<Grain>("month");
  const [periodId, setPeriodId] = useState(catalog.month[catalog.month.length - 1].id);
  const [periodFrom, setPeriodFrom] = useState(fileBounds.min);
  const [periodTo, setPeriodTo] = useState(fileBounds.max);
  const [compareFrom, setCompareFrom] = useState(fileBounds.min);
  const [compareTo, setCompareTo] = useState(fileBounds.max);
  const [platforms, setPlatformIds] = useState<PaidPlatformId[]>([...paidPlatformOrder]);

  const listed: Span = grain === "custom"
    ? { id: "custom", label: rangeLabel(periodFrom, periodTo), from: periodFrom, to: periodTo }
    : catalog[grain].find((item) => item.id === periodId) ?? catalog[grain][catalog[grain].length - 1];
  const current = dataSpan(listed);
  const previous = getComparisonRange(current, grain);

  const chooseGrain = (next: Grain) => {
    if (next === "custom" && grain !== "custom") {
      const selected = dataSpan(catalog[grain].find((item) => item.id === periodId) ?? current);
      const prior = getComparisonRange(selected, grain);
      setPeriodFrom(clampDate(selected.from, fileBounds.min, fileBounds.max));
      setPeriodTo(clampDate(selected.to, fileBounds.min, fileBounds.max));
      setCompareFrom(clampDate(prior.from, fileBounds.min, fileBounds.max));
      setCompareTo(clampDate(prior.to, fileBounds.min, fileBounds.max));
    }
    if (next !== "custom" && !catalog[next].some((item) => item.id === periodId)) {
      setPeriodId(catalog[next][catalog[next].length - 1].id);
    }
    setGrain(next);
  };

  const value: DashboardPeriod = {
    grain,
    chooseGrain,
    current,
    previous,
    comparison: `vs ${chipLabel(previous)}`,
    setPeriodId,
    periodFrom,
    periodTo,
    compareFrom,
    compareTo,
    setPeriodFrom,
    setPeriodTo,
    setCompareFrom,
    setCompareTo,
    platforms,
    setPlatforms: (next) => setPlatformIds(paidPlatformOrder.filter((id) => next.includes(id))),
  };

  return <DashboardPeriodContext.Provider value={value}>{children}</DashboardPeriodContext.Provider>;
}

export function useDashboardPeriod() {
  const value = useContext(DashboardPeriodContext);
  if (!value) throw new Error("useDashboardPeriod must be used inside the shell");
  return value;
}
