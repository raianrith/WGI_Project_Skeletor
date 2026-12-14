"use client";

import { SourceLogo } from "@/app/components/source-logo";
import { platformGroups } from "@/lib/onboarding";

export function PlatformPicker({
  selected,
  others,
  onToggle,
  onToggleOther,
  onOtherText,
}: {
  selected: readonly string[];
  others: Readonly<Record<string, string>>;
  onToggle: (id: string) => void;
  onToggleOther: (group: string) => void;
  onOtherText: (group: string, text: string) => void;
}) {
  return (
    <div className="platform-sets">
      {platformGroups.map((group) => {
        const open = Object.prototype.hasOwnProperty.call(others, group.id);
        return (
          <fieldset className="platform-set" key={group.id}>
            <legend>{group.label}</legend>
            <div className="platform-chips">
              {group.platforms.map((item) => {
                const on = selected.includes(item.id);
                return (
                  <label key={item.id} className={on ? "platform-chip on" : "platform-chip"}>
                    <input
                      type="checkbox"
                      name="platform"
                      value={item.id}
                      checked={on}
                      onChange={() => onToggle(item.id)}
                    />
                    <SourceLogo name={item.label} />
                    <span>{item.label}</span>
                  </label>
                );
              })}
              <label className={open ? "platform-chip on" : "platform-chip"}>
                <input
                  type="checkbox"
                  name="other"
                  value={group.id}
                  checked={open}
                  onChange={() => onToggleOther(group.id)}
                />
                <svg className="platform-plus" viewBox="0 0 18 18" aria-hidden="true">
                  <circle cx="9" cy="9" r="7.25" />
                  <path d="M9 5.5v7M5.5 9h7" />
                </svg>
                <span>Other</span>
              </label>
            </div>
            {open ? (
              <label className="setup-field platform-other">
                Other platforms
                <input
                  name={`other-${group.id}`}
                  value={others[group.id] ?? ""}
                  onChange={(event) => onOtherText(group.id, event.target.value)}
                  placeholder="Separate names with commas"
                  autoComplete="off"
                  required
                />
              </label>
            ) : null}
          </fieldset>
        );
      })}
    </div>
  );
}
