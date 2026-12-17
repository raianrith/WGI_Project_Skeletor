"use client";

import { useMemo, useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown, Search } from "lucide-react";

export type SelectOption = { value: string; label: string; disabled?: boolean };
export type SelectGroup = { label?: string; options: SelectOption[] };

type Common = {
  label: string;
  placeholder?: string;
  allLabel?: string;
  groups?: SelectGroup[];
  options?: SelectOption[];
  disabled?: boolean;
};

type Single = Common & {
  multiple?: false;
  value: string;
  onChange: (value: string) => void;
};

type Multi = Common & {
  multiple: true;
  value: string[];
  onChange: (value: string[]) => void;
};

export function Select(props: Single | Multi) {
  const groups = useMemo(() => flattenGroups(props.groups, props.options), [props.groups, props.options]);
  const flat = groups.flatMap((group) => group.options);
  const searchable = flat.length > 10;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [container, setContainer] = useState<HTMLElement | undefined>(undefined);
  const selected = new Set(props.multiple ? props.value : [props.value]);
  const picked = flat.filter((option) => selected.has(option.value)).map((option) => option.label);
  const current = props.multiple
    ? props.value.length === 0
      ? props.placeholder ?? "None"
      : props.value.length === flat.length
        ? props.allLabel ?? props.placeholder ?? picked.join(", ")
        : picked.join(", ")
    : flat.find((option) => option.value === props.value)?.label ?? props.placeholder ?? "Select";
  const needle = query.trim().toLowerCase();
  const visible = groups
    .map((group) => ({
      ...group,
      options: group.options.filter((option) => !needle || option.label.toLowerCase().includes(needle)),
    }))
    .filter((group) => group.options.length);

  function choose(value: string) {
    if (props.multiple) {
      const next = props.value.includes(value) ? props.value.filter((item) => item !== value) : [...props.value, value];
      props.onChange(next);
      return;
    }
    props.onChange(value);
    setOpen(false);
  }

  return (
    <Popover.Root open={open} onOpenChange={(next) => { setOpen(next); if (!next) setQuery(""); }}>
      <Popover.Trigger asChild>
        <button
          type="button"
          className="ui-select"
          aria-label={props.label}
          disabled={props.disabled}
          ref={(node) => {
            const next = node?.closest("dialog") ?? undefined;
            setContainer((current) => (current === next ? current : next));
          }}
        >
          <span>{current}</span>
          <ChevronDown size={16} aria-hidden="true" />
        </button>
      </Popover.Trigger>
      <Popover.Portal container={container}>
        <Popover.Content className="ui-select-menu" align="start" sideOffset={4}>
          {searchable ? (
            <label className="ui-select-search">
              <Search size={14} aria-hidden="true" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search" aria-label={`Search ${props.label}`} />
            </label>
          ) : null}
          <div role="listbox" aria-label={props.label} aria-multiselectable={props.multiple || undefined}>
            {visible.map((group) => (
              <div key={group.label ?? group.options[0]?.value} className="ui-select-group">
                {group.label ? <p>{group.label}</p> : null}
                {group.options.map((option) => {
                  const on = selected.has(option.value);
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="option"
                      aria-selected={on}
                      disabled={option.disabled}
                      className="ui-select-option"
                      onClick={() => choose(option.value)}
                    >
                      {props.multiple ? <span className={on ? "ui-check on" : "ui-check"} aria-hidden="true" /> : null}
                      <span>{option.label}</span>
                      {props.multiple || !on ? null : <Check size={16} aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            ))}
            {visible.length ? null : <p className="ui-select-empty">No matches</p>}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function flattenGroups(groups?: SelectGroup[], options?: SelectOption[]): SelectGroup[] {
  if (groups?.length) return groups;
  return [{ options: options ?? [] }];
}
