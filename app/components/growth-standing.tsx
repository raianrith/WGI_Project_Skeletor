"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { loadGrowth } from "@/app/growth/actions";
import { cellState, stateFor } from "@/lib/growth-engine/score";
import { capabilitiesIn } from "@/lib/growth-engine/template";
import { levels, type Capability, type ClientGrowth } from "@/lib/growth-engine/types";

const statusName: Record<string, string> = { idea: "Idea", planned: "Planned", "in progress": "In progress", done: "Done" };

export function GrowthStanding({ clientId, clientName, chapterId, topic }: { clientId: string; clientName: string; chapterId: string; topic: string }) {
  const [data, setData] = useState<{ growth: ClientGrowth; book: Capability[] } | null>(null);
  useEffect(() => {
    let cancel = false;
    loadGrowth(clientId).then((result) => {
      if (!cancel) setData({ growth: result.growth, book: result.book });
    }).catch(() => {
      if (!cancel) setData({ growth: { chapters: [], capabilities: [], initiatives: [], changelog: [] }, book: [] });
    });
    return () => { cancel = true; };
  }, [clientId]);

  if (!data) return <p className="chart-note">Loading Growth Engine scores…</p>;
  const rows = (data.book.length ? data.book.filter((row) => row.chapterId === chapterId) : capabilitiesIn(chapterId)).sort((left, right) => left.order - right.order);
  const scored = rows.filter((row) => stateFor(data.growth, row.id)?.pursuing);
  const work = data.growth.initiatives.filter((row) => row.chapterId === chapterId).sort((left, right) => left.order - right.order);

  if (!scored.length && !work.length) {
    return (
      <div className="chart lead-empty">
        <p>{topic} is not scored for {clientName} yet. Once Weidert sets current and target levels in the Growth Engine, the gaps and the work to close them show up here.</p>
        <Link href="/growth" className="lead-link">Open Growth Engine</Link>
      </div>
    );
  }

  return (
    <div className="lead-standing">
      <figure className="chart">
        <figcaption>Capabilities Against Target</figcaption>
        <ul className="lead-ladder">
          {rows.map((row) => {
            const state = stateFor(data.growth, row.id);
            const pursuing = Boolean(state?.pursuing);
            const gap = state && pursuing ? state.target - state.current : 0;
            return (
              <li key={row.id}>
                <div>
                  <strong>{row.name}</strong>
                  <span>{state && pursuing ? `Level ${state.current} of 5, target ${state.target}` : "Not a focus right now"}</span>
                </div>
                <span className="lead-steps" aria-label={state && pursuing ? `Now level ${state.current}, target level ${state.target}` : "Not scored"}>
                  {levels.map((level) => <i key={level} className={`is-${state ? cellState(state.current, state.target, level, pursuing) : "idle"}`} />)}
                </span>
                <span className="lead-gap">{pursuing ? (gap > 0 ? `${gap} ${gap === 1 ? "level" : "levels"} to go` : "At target") : "—"}</span>
              </li>
            );
          })}
        </ul>
        <p className="chart-note">Filled steps are met, the dark step is today, and outlined steps are the gap to the target.</p>
      </figure>
      <figure className="chart">
        <figcaption>What We’re Doing About It</figcaption>
        {work.length ? (
          <ul className="lead-work">
            {work.map((row) => (
              <li key={row.id}>
                <span>{row.title}</span>
                <span className={`lead-status is-${row.status.replace(" ", "-")}`}>{statusName[row.status] ?? row.status}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="chart-note">No {topic.toLowerCase()} initiatives are planned yet.</p>
        )}
        <Link href="/growth" className="lead-link">Open Growth Engine</Link>
      </figure>
    </div>
  );
}
