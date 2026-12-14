"use client";

import { windows, windowMeta, type WindowId } from "@/lib/history";
import { useAudience } from "@/lib/audience";
import { usePeriod } from "@/lib/period";
import { Select } from "./ui/select";
import { SourceLogo } from "./source-logo";

export function Compare({ compact = false, choices }: { compact?: boolean; choices?: WindowId[] }) {
  const { clientId } = useAudience();
  const { window, setWindow } = usePeriod();
  const items = windows.filter((item) => !choices || choices.includes(item.id));
  const selected = items.some((item) => item.id === window) ? window : items[0].id;
  const meta = windowMeta(selected, clientId);

  return (
    <div className="compare">
      <label>
        Compare
        <Select
          label="Compare"
          value={selected}
          onChange={(value) => setWindow(value as WindowId)}
          options={items.map((item) => ({
            value: item.id,
            label: clientId === "pq" && item.id === "half" ? "November vs August" : item.label,
          }))}
        />
      </label>
      {compact ? null : (
        <p className="lede">
          {meta.current} against {meta.previous}. Sample figures, named from the source catalog.
        </p>
      )}
    </div>
  );
}

export function WindowReadout({
  rows,
  windowId,
  caption,
  currentLabel,
  previousLabel,
}: {
  rows: { name: string; source: string; current: string; previous: string; delta: string; hold?: boolean }[];
  windowId?: WindowId;
  caption?: string;
  currentLabel?: string;
  previousLabel?: string;
}) {
  const meta = windowMeta(windowId ?? usePeriod().window, useAudience().clientId);
  const current = currentLabel ?? meta.current;
  const previous = previousLabel ?? meta.previous;
  return (
    <div className="region">
      <table>
        <caption>{caption ?? `${current} against ${previous}`}</caption>
        <thead>
          <tr>
            <th>Metric</th>
            <th>Source Field</th>
            <th className="num">{current}</th>
            <th className="num">{previous}</th>
            <th className="num">Change</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name}>
              <td className={row.hold ? "hold" : undefined}>{row.name}</td>
              <td>
                <span className="source-name">
                  <SourceLogo name={row.source} />
                  {row.source}
                </span>
              </td>
              <td className="num">{row.current}</td>
              <td className="num">{row.previous}</td>
              <td className="num">{row.delta}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
