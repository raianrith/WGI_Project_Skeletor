"use client";

import { useRouter } from "next/navigation";
import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import { ClientMark } from "@/app/components/client-mark";
import { PlatformPicker } from "@/app/components/platform-picker";
import { clientSourceCoverage } from "@/lib/client-deals";
import type { StoredClient } from "@/lib/onboarding";
import type { ClientId } from "@/lib/sample";
import { deleteClientInfo, saveClientInfo, type ClientInfoState } from "./actions";

const empty: ClientInfoState = { error: "" };

type Person = { key: string; name: string; email: string; phone: string };

function blankPerson(): Person {
  return { key: crypto.randomUUID(), name: "", email: "", phone: "" };
}

function knownId(id: string): id is ClientId {
  return id === "pq" || id === "apex" || id === "northline";
}

function initials(name: string) {
  const letters = name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "");
  return letters.join("") || "•";
}

export function ClientDirectory({ records, startNew = false }: { records: StoredClient[]; startNew?: boolean }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(startNew ? "new" : null);
  const [sort, setSort] = useState<{ key: "name" | "coverage"; dir: "asc" | "desc" }>({ key: "coverage", dir: "asc" });
  const close = useCallback(() => {
    setEditing(null);
    router.replace("/clients");
  }, [router]);
  const refresh = useCallback(() => {
    setEditing(null);
    router.replace("/clients");
    router.refresh();
  }, [router]);

  return (
    <div className="client-directory">
      {editing ? null : (
        <div className="client-directory-bar">
          <button type="button" className="setup-save" onClick={() => setEditing("new")}>
            Add a client
          </button>
        </div>
      )}
      {editing ? (
        <ClientEditor
          key={editing}
          record={editing === "new" ? null : records.find((item) => item.id === editing) ?? null}
          onCancel={close}
          onSaved={refresh}
        />
      ) : (
        <>
        <CoverageTable records={records} sort={sort} onSort={(key) => setSort((current) => ({ key, dir: current.key === key && current.dir === "asc" ? "desc" : "asc" }))} />
        <ul className="client-cards">
          {records.map((record) => (
            <li key={record.id}>
              <article className="client-card">
                <span className="client-card-body">
                <span className="client-card-top">
                  {knownId(record.id) ? <ClientMark id={record.id} /> : (
                    <svg className="client-mark" viewBox="0 0 48 48" aria-hidden="true">
                      <rect width="48" height="48" rx="12" fill="#111111" />
                      <text x="24" y="31" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="700">{initials(record.name)}</text>
                    </svg>
                  )}
                  <span className="client-card-name">{record.name}</span>
                </span>
                {record.people.length ? (
                  <span className="client-card-people">
                    {record.people.map((person, index) => (
                      <span className="client-card-person" key={`${record.id}-${index}`}>
                        {person.name ? <span>{person.name}</span> : null}
                        {person.email ? <span>{person.email}</span> : null}
                        {person.phone ? <span>{person.phone}</span> : null}
                      </span>
                    ))}
                  </span>
                ) : null}
                </span>
                <span className="client-card-actions">
                  <button type="button" className="row-open" onClick={() => setEditing(record.id)}>
                    Update<span className="sr"> {record.name}</span>
                  </button>
                  <DeleteClient id={record.id} name={record.name} onDeleted={refresh} />
                </span>
              </article>
            </li>
          ))}
        </ul>
        </>
      )}
    </div>
  );
}

function CoverageTable({
  records,
  sort,
  onSort,
}: {
  records: StoredClient[];
  sort: { key: "name" | "coverage"; dir: "asc" | "desc" };
  onSort: (key: "name" | "coverage") => void;
}) {
  const rows = records.map((record) => ({ record, coverage: clientSourceCoverage(record.id) }));
  rows.sort((left, right) => {
    const direction = sort.dir === "asc" ? 1 : -1;
    if (sort.key === "name") return left.record.name.localeCompare(right.record.name) * direction;
    if (left.coverage == null && right.coverage == null) return left.record.name.localeCompare(right.record.name);
    if (left.coverage == null) return 1;
    if (right.coverage == null) return -1;
    return (left.coverage - right.coverage) * direction;
  });
  return (
    <table className="coverage-table">
      <caption className="sr">Source coverage for each client</caption>
      <thead>
        <tr>
          <th scope="col" aria-sort={sort.key === "name" ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}><button type="button" onClick={() => onSort("name")}>Client {sort.key === "name" ? <SortMark dir={sort.dir} /> : null}</button></th>
          <th scope="col" aria-sort={sort.key === "coverage" ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}><button type="button" onClick={() => onSort("coverage")}>Source coverage {sort.key === "coverage" ? <SortMark dir={sort.dir} /> : null}</button></th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ record, coverage }) => (
          <tr key={record.id}>
            <th scope="row">{record.name}</th>
            <td>{coverage == null ? "—" : coverageText(coverage)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function SortMark({ dir }: { dir: "asc" | "desc" }) {
  return <svg className={dir === "desc" ? "sort-mark down" : "sort-mark"} viewBox="0 0 12 8" aria-hidden="true"><path d="M1 6.5 6 1.5 11 6.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function coverageText(value: number) {
  const rounded = Math.round(value * 1000) / 10;
  return `${Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)}%`;
}

function DeleteClient({ id, name, onDeleted }: { id: string; name: string; onDeleted: () => void }) {
  const [state, action, pending] = useActionState(deleteClientInfo, empty);
  const [armed, setArmed] = useState(false);
  const reported = useRef("");

  useEffect(() => {
    if (state.deleted && reported.current !== state.deleted) {
      reported.current = state.deleted;
      onDeleted();
    }
  }, [state.deleted, onDeleted]);

  if (!armed) {
    return (
      <button type="button" className="client-card-delete" onClick={() => setArmed(true)}>
        Delete<span className="sr"> {name}</span>
      </button>
    );
  }

  return (
    <form className="client-card-confirm" action={action}>
      <input type="hidden" name="id" value={id} />
      <span>Delete {name}?</span>
      <button type="submit" className="client-card-delete" disabled={pending}>{pending ? "Deleting" : "Delete"}</button>
      <button type="button" className="onboard-add" onClick={() => setArmed(false)}>Keep</button>
      {state.error ? <span className="setup-error">{state.error}</span> : null}
    </form>
  );
}

function ClientEditor({
  record,
  onCancel,
  onSaved,
}: {
  record: StoredClient | null;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [state, action, pending] = useActionState(saveClientInfo, empty);
  const [client, setClient] = useState(record?.name ?? "");
  const [people, setPeople] = useState<Person[]>(
    record?.people.length ? record.people.map((person) => ({ ...person, key: crypto.randomUUID() })) : [blankPerson()],
  );
  const [platforms, setPlatforms] = useState<string[]>(record?.platforms ?? []);
  const [others, setOthers] = useState<Record<string, string>>(() => {
    const notes: Record<string, string> = {};
    for (const item of record?.others ?? []) notes[item.group] = item.text;
    return notes;
  });
  const reported = useRef("");

  useEffect(() => {
    if (state.saved && reported.current !== state.saved) {
      reported.current = state.saved;
      onSaved();
    }
  }, [state.saved, onSaved]);

  function updatePerson(key: string, field: "name" | "email" | "phone", value: string) {
    setPeople((current) => current.map((person) => (person.key === key ? { ...person, [field]: value } : person)));
  }

  return (
    <form className="onboard client-editor" action={action}>
      <div className="client-editor-title">
        {record ? (
          knownId(record.id) ? <ClientMark id={record.id} /> : (
            <svg className="client-mark" viewBox="0 0 48 48" aria-hidden="true">
              <rect width="48" height="48" rx="12" fill="#111111" />
              <text x="24" y="31" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="700">{initials(record.name)}</text>
            </svg>
          )
        ) : null}
        <h2>{record ? `Update ${record.name}` : "Add a client"}</h2>
      </div>
      <input type="hidden" name="id" value={record?.id ?? "new"} />
      {record?.known ? (
        <p className="lede">{record.name}{record.standIn ? " is a stand-in." : " keeps this name on the dashboard."}</p>
      ) : (
        <label className="setup-field">
          Client name
          <input name="client" value={client} onChange={(event) => setClient(event.target.value)} autoComplete="organization" required />
        </label>
      )}
      <fieldset className="onboard-people">
        <legend>People</legend>
        {people.map((person, index) => (
          <div className="onboard-person" key={person.key}>
            <label className="setup-field">
              Name
              <input name="personName" value={person.name} onChange={(event) => updatePerson(person.key, "name", event.target.value)} autoComplete="name" />
            </label>
            <label className="setup-field">
              Email
              <input name="personEmail" type="email" value={person.email} onChange={(event) => updatePerson(person.key, "email", event.target.value)} autoComplete="email" />
            </label>
            <label className="setup-field">
              Phone
              <input name="personPhone" type="tel" value={person.phone} onChange={(event) => updatePerson(person.key, "phone", event.target.value)} autoComplete="tel" />
            </label>
            {people.length > 1 ? (
              <button type="button" className="onboard-remove" onClick={() => setPeople((current) => current.filter((item) => item.key !== person.key))}>
                Remove<span className="sr"> person {index + 1}</span>
              </button>
            ) : <span />}
          </div>
        ))}
        <button type="button" className="onboard-add" onClick={() => setPeople((current) => [...current, blankPerson()])}>
          Add a person
        </button>
      </fieldset>
      <PlatformPicker
        selected={platforms}
        others={others}
        onToggle={(id) => setPlatforms((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))}
        onToggleOther={(group) => setOthers((current) => {
          if (Object.prototype.hasOwnProperty.call(current, group)) {
            const next = { ...current };
            delete next[group];
            return next;
          }
          return { ...current, [group]: "" };
        })}
        onOtherText={(group, text) => setOthers((current) => ({ ...current, [group]: text }))}
      />
      {state.error ? <p className="setup-error">{state.error}</p> : null}
      <div className="onboard-actions">
        <button type="button" className="onboard-add" onClick={onCancel}>Cancel</button>
        <button type="submit" className="setup-save" disabled={pending}>{pending ? "Saving" : "Save"}</button>
      </div>
    </form>
  );
}
