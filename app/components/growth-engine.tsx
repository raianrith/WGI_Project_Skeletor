"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { MoreHorizontal, TrendingUp } from "lucide-react";
import { useAudience } from "@/lib/audience";
import { loadGrowth, saveGrowth } from "@/app/growth/actions";
import { applyGrowthMutation } from "@/lib/growth-engine/mutate";
import { anyPursuing, cellState, chapterActive, chapterName, chapterSummary, clusterOffset, placeInitiatives, stateFor } from "@/lib/growth-engine/score";
import { capabilitiesIn, chapters } from "@/lib/growth-engine/template";
import type { Capability, ClientGrowth, Criteria, Initiative, InitiativeStatus, Level } from "@/lib/growth-engine/types";
import { isLevel, levels, quadrantLabel, quadrantOrder } from "@/lib/growth-engine/types";
import { Card } from "./ui/card";
import { EmptyState } from "./ui/empty-state";
import { SectionHeader } from "./ui/section-header";
import { Select } from "./ui/select";
import "./growth-engine.css";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function relative(iso: string) {
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return "";
  const minutes = Math.round((Date.now() - then) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

function shortDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${months[date.getMonth()]} ${date.getDate()}`;
}

function latestStamp(growth: ClientGrowth) {
  const times = [
    ...growth.changelog.map((entry) => entry.at),
    ...growth.capabilities.map((row) => row.updatedAt),
  ].filter(Boolean).sort();
  return times.at(-1) ?? "";
}

export function GrowthEngine() {
  const { client, clientId } = useAudience();
  const [growth, setGrowth] = useState<ClientGrowth | null>(null);
  const [book, setBook] = useState<Capability[]>([]);
  const [canEdit, setCanEdit] = useState(false);
  const [editing, setEditing] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [aboutChart, setAboutChart] = useState(false);
  const [aboutPage, setAboutPage] = useState(false);
  const [hot, setHot] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const [history, setHistory] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const [menuBox, setMenuBox] = useState<{ top: number; left: number } | null>(null);
  const [noteFor, setNoteFor] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [criteriaFor, setCriteriaFor] = useState<string | null>(null);
  const [draftCriteria, setDraftCriteria] = useState<Criteria | null>(null);
  const [initiativeFor, setInitiativeFor] = useState<Initiative | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [tools, setTools] = useState<HTMLElement | null>(null);
  const [banner, setBanner] = useState<HTMLElement | null>(null);
  const plotRef = useRef<HTMLDivElement>(null);
  const saveQueue = useRef(Promise.resolve());
  const revision = useRef(0);
  const menuOpenedAt = useRef(0);

  const closeMenu = () => {
    setMenu(null);
    setMenuBox(null);
    setNoteFor(null);
  };

  useLayoutEffect(() => {
    setTools(document.getElementById("growth-tools"));
    setBanner(document.getElementById("growth-banner"));
  }, []);

  useEffect(() => {
    let cancel = false;
    setLoaded(false);
    loadGrowth(clientId).then((result) => {
      if (cancel) return;
      setGrowth(result.growth);
      setBook(result.book);
      setCanEdit(result.canEdit);
      setEditing(false);
      setLoaded(true);
    }).catch(() => {
      if (!cancel) setLoaded(true);
    });
    return () => { cancel = true; };
  }, [clientId]);

  const commit = (mutation: Parameters<typeof saveGrowth>[1]) => {
    if (!growth) return;
    const previousGrowth = growth;
    const previousBook = book;
    const applied = applyGrowthMutation(growth, book, mutation, author || "Weidert", new Date().toISOString());
    if (applied.error) {
      setError(applied.error);
      return;
    }
    const id = ++revision.current;
    setError("");
    setGrowth(applied.growth);
    if (applied.criteria) {
      const next = applied.criteria;
      setBook((current) => current.map((row) => row.id === next.capabilityId ? { ...row, criteria: next.criteria } : row));
    }
    saveQueue.current = saveQueue.current.then(async () => {
      const result = await saveGrowth(clientId, mutation);
      if (id !== revision.current) return;
      if (result.error) {
        setGrowth(previousGrowth);
        setBook(previousBook);
        setError(result.error);
        return;
      }
      setGrowth(result.growth);
      setBook(result.book);
    }).catch(() => {
      if (id !== revision.current) return;
      setGrowth(previousGrowth);
      setBook(previousBook);
      setError("Growth Engine could not be saved.");
    });
  };

  useEffect(() => {
    if (!menu) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest(".growth-menu, .growth-menu-wrap")) return;
      closeMenu();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMenu();
    };
    const onScroll = () => {
      if (Date.now() - menuOpenedAt.current < 200) return;
      closeMenu();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    document.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("scroll", onScroll, true);
    };
  }, [menu]);

  const placed = useMemo(() => growth ? placeInitiatives(growth.initiatives) : [], [growth]);
  const offsets = useMemo(() => clusterOffset(placed), [placed]);
  const setup = growth ? anyPursuing(growth) : false;
  const stamp = growth ? latestStamp(growth) : "";
  const author = growth?.changelog[0]?.by || growth?.capabilities.find((row) => row.updatedBy)?.updatedBy || "";

  const toolsNode = tools && growth ? createPortal(
    <>
      {stamp ? <span className="as-of">Updated {relative(stamp)}{author ? ` by ${author}` : ""}</span> : null}
      {canEdit ? <button type="button" className="alloc-edit" onClick={() => setHistory(true)}>View history</button> : null}
      {canEdit ? <button type="button" className="alloc-edit" aria-pressed={editing} onClick={() => setEditing((value) => !value)}>{editing ? "Editing" : "Edit"}</button> : null}
    </>,
    tools,
  ) : null;

  const bannerNode = banner && editing && canEdit ? createPortal(
    <div className="growth-banner">
      <p>Editing Growth Engine for {client.name}. Changes save automatically.</p>
      {error ? <p className="growth-error">{error}</p> : null}
      <button type="button" onClick={() => setEditing(false)}>Done</button>
    </div>,
    banner,
  ) : null;

  return (
    <div className="growth-page">
      {toolsNode}
      {bannerNode}
      <SectionHeader title="Core Growth Engine" description="How mature each part of the growth engine is, where it should be next trimester, and where to invest first." />
      {!loaded || !growth ? <p className="growth-wait">Loading Growth Engine.</p> : !setup && !editing ? (
        <Card>
          <EmptyState
            icon={<TrendingUp size={20} />}
            title="Growth Engine not set up yet."
            action={canEdit ? <button type="button" className="growth-setup" onClick={() => setEditing(true)}>Start setup</button> : undefined}
          />
        </Card>
      ) : (
        <>
          <div className="growth-grid">
            <Card
              title="Capability level vs. target, by chapter"
              actions={<span className="growth-legend"><i className="now" />Now <i className="target" />Target</span>}
              footer={<About open={aboutChart} onToggle={() => setAboutChart((value) => !value)} copy="Averages include only capabilities the client is pursuing. A chapter that is not active yet is left out of the chart." />}
            >
              <div className="growth-scale" aria-hidden="true">{[0, 1, 2, 3, 4, 5].map((tick) => <span key={tick}>{tick}</span>)}</div>
              <div className="growth-bars">
                {chapters.map((chapter) => {
                  const summary = chapterSummary(growth, chapter.id, book);
                  return (
                    <div key={chapter.id} className={summary.active ? "growth-bar-row" : "growth-bar-row is-inactive"}>
                      <div>
                        <strong>{chapter.name}</strong>
                        <span>{summary.active ? `${summary.atTarget} of ${summary.total} at target` : "Not active yet"}</span>
                      </div>
                      {summary.active ? (
                        <div className="growth-bar-plot" aria-label={`${chapter.name}. Now ${summary.now.toFixed(1)}. Target ${summary.target.toFixed(1)}. ${summary.atTarget} of ${summary.total} at target.`}>
                          <span className="now" style={{ width: `${(summary.now / 5) * 100}%` }}><b>{summary.now.toFixed(1)}</b></span>
                          <span className="target" style={{ width: `${(summary.target / 5) * 100}%` }}><b>{summary.target.toFixed(1)}</b></span>
                        </div>
                      ) : <div className="growth-bar-plot" />}
                    </div>
                  );
                })}
              </div>
            </Card>
            <Card title="Where to invest next: impact vs. effort">
              <div className="growth-plot" onMouseLeave={() => setHot(null)}>
                <div className="growth-field" ref={plotRef}>
                <div className="growth-quad quick">Quick wins</div>
                <div className="growth-quad big">Big bets</div>
                <div className="growth-quad easy">Easy adds</div>
                <div className="growth-quad later">Later</div>
                <i className="growth-rule vertical" aria-hidden="true" />
                <i className="growth-rule horizontal" aria-hidden="true" />
                {placed.map((initiative) => {
                  const offset = offsets.get(initiative.id) ?? { x: 0, y: 0 };
                  const x = ((initiative.effort - 1) / 4) * 100;
                  const y = ((5 - initiative.impact) / 4) * 100;
                  return (
                    <button
                      key={initiative.id}
                      type="button"
                      className={hot === initiative.id ? "growth-dot is-hot" : "growth-dot"}
                      style={{ left: `calc(${x}% + ${offset.x}px)`, top: `calc(${y}% + ${offset.y}px)` }}
                      aria-label={`${initiative.number}. ${initiative.title}. ${chapterName(initiative.chapterId)}. Impact ${initiative.impact}. Effort ${initiative.effort}. ${initiative.status}.`}
                      onMouseEnter={() => setHot(initiative.id)}
                      onFocus={() => setHot(initiative.id)}
                      onPointerDown={(event) => {
                        if (!editing) return;
                        const plot = plotRef.current;
                        if (!plot) return;
                        event.currentTarget.setPointerCapture(event.pointerId);
                        const move = (next: PointerEvent) => {
                          const rect = plot.getBoundingClientRect();
                          const effort = snap((next.clientX - rect.left) / rect.width);
                          const impact = snap(1 - (next.clientY - rect.top) / rect.height);
                          setGrowth((current) => current && {
                            ...current,
                            initiatives: current.initiatives.map((row) => row.id === initiative.id ? { ...row, impact, effort } : row),
                          });
                        };
                        const up = (next: PointerEvent) => {
                          event.currentTarget.releasePointerCapture(event.pointerId);
                          event.currentTarget.removeEventListener("pointermove", move);
                          event.currentTarget.removeEventListener("pointerup", up);
                          const rect = plot.getBoundingClientRect();
                          const effort = snap((next.clientX - rect.left) / rect.width);
                          const impact = snap(1 - (next.clientY - rect.top) / rect.height);
                          if (effort !== initiative.effort || impact !== initiative.impact) void commit({ type: "position", id: initiative.id, impact, effort });
                        };
                        event.currentTarget.addEventListener("pointermove", move);
                        event.currentTarget.addEventListener("pointerup", up);
                      }}
                    >
                      {initiative.number}
                      {hot === initiative.id ? (
                        <span className="growth-tip" role="tooltip">
                          <strong>{initiative.title}</strong>
                          <span>{chapterName(initiative.chapterId)}</span>
                          <span>Impact {initiative.impact} · Effort {initiative.effort}</span>
                          <span>{initiative.status}</span>
                        </span>
                      ) : null}
                    </button>
                  );
                })}
                </div>
              </div>
              <div className="growth-invest-list">
                {quadrantOrder.map((quadrant) => {
                  const rows = placed.filter((item) => item.quadrant === quadrant);
                  if (!rows.length) return null;
                  return (
                    <section key={quadrant}>
                      <h4>{quadrantLabel[quadrant]}</h4>
                      {rows.map((initiative) => (
                        <div
                          key={initiative.id}
                          className={hot === initiative.id ? "growth-invest is-hot" : "growth-invest"}
                          onMouseEnter={() => setHot(initiative.id)}
                          onMouseLeave={() => setHot(null)}
                        >
                          <span className="growth-num">{initiative.number}</span>
                          <strong>{initiative.title}</strong>
                          <span className="growth-meta">
                            <span className="growth-pill muted">{chapterName(initiative.chapterId)}</span>
                            <span className="growth-score">Impact {initiative.impact} · Effort {initiative.effort}</span>
                            <span className={`growth-pill status ${initiative.status.replace(" ", "-")}`}>{initiative.status}</span>
                          </span>
                          {editing ? (
                            <span className="growth-row-actions">
                              {confirmId === initiative.id ? (
                                <>
                                  <button type="button" onClick={() => setConfirmId(null)}>Cancel</button>
                                  <button type="button" className="danger" onClick={() => { setConfirmId(null); void commit({ type: "initiative-delete", id: initiative.id }); }}>Delete</button>
                                </>
                              ) : (
                                <>
                                  <button type="button" onClick={() => setInitiativeFor(initiative)}>Edit</button>
                                  <button type="button" onClick={() => setConfirmId(initiative.id)}>Delete</button>
                                </>
                              )}
                            </span>
                          ) : null}
                        </div>
                      ))}
                    </section>
                  );
                })}
              </div>
              {editing ? <button type="button" className="ui-select growth-add" onClick={() => setInitiativeFor(blankInitiative(growth))}>+ Add initiative</button> : null}
            </Card>
          </div>
          <Card title="What must be true for each level" actions={<LevelLegend />}>
            <div className="growth-table-wrap">
              <table className="growth-table">
                <thead>
                  <tr>
                    <th>Capability</th>
                    {levels.map((level) => <th key={level}>Level {level}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {chapters.map((chapter) => {
                    const summary = chapterSummary(growth, chapter.id, book);
                    const open = !collapsed.includes(chapter.id);
                    const rows = book.filter((capability) => capability.chapterId === chapter.id).sort((left, right) => left.order - right.order);
                    return (
                      <ChapterBlock
                        key={chapter.id}
                        name={chapter.name}
                        summary={summary.active ? `${summary.atTarget} of ${summary.total} capabilities at target` : `${summary.atTarget} of ${summary.total} capabilities at target · chapter not active yet`}
                        open={open}
                        editing={editing}
                        active={chapterActive(growth, chapter.id)}
                        onToggle={() => setCollapsed((current) => current.includes(chapter.id) ? current.filter((id) => id !== chapter.id) : [...current, chapter.id])}
                        onActive={(active) => void commit({ type: "chapter", chapterId: chapter.id, active })}
                      >
                        {open ? rows.map((capability) => {
                          const state = stateFor(growth, capability.id);
                          if (!state) return null;
                          const pursuing = state.pursuing;
                          return (
                            <tr key={capability.id} className={pursuing ? undefined : "is-idle"}>
                              <th>
                                <span className="growth-cap">{capability.name}{pursuing && state.current === state.target ? <em>At target</em> : null}</span>
                                <small>{pursuing ? `Level ${state.current} → target ${state.target}` : "Not pursuing"}</small>
                                {state.note ? <small className="growth-note">{state.note}</small> : null}
                                {editing ? (
                                  <span className="growth-menu-wrap">
                                    <button type="button" aria-label={`Edit ${capability.name}`} aria-expanded={menu === capability.id} onClick={(event) => {
                                      const rect = event.currentTarget.getBoundingClientRect();
                                      menuOpenedAt.current = Date.now();
                                      setMenu(menu === capability.id ? null : capability.id);
                                      setMenuBox({ top: rect.bottom + 4, left: rect.left });
                                      setNote(state.note ?? "");
                                    }}>
                                      <MoreHorizontal size={16} aria-hidden="true" />
                                    </button>
                                    {menu === capability.id && menuBox ? createPortal(
                                      <span className="growth-menu" role="menu" style={{ top: menuBox.top, left: menuBox.left }}>
                                        <span>Set target</span>
                                        <span className="growth-segments">
                                          {levels.map((level) => <button key={level} type="button" aria-pressed={state.target === level} onClick={() => commit({ type: "target", capabilityId: capability.id, target: level })}>{level}</button>)}
                                        </span>
                                        <button type="button" onClick={() => { closeMenu(); commit({ type: "pursuing", capabilityId: capability.id, pursuing: !state.pursuing }); }}>{state.pursuing ? "Mark not pursuing" : "Mark pursuing"}</button>
                                        <button type="button" onClick={() => setNoteFor(noteFor === capability.id ? null : capability.id)}>Add note</button>
                                        {noteFor === capability.id ? (
                                          <label>
                                            Note
                                            <input value={note} onChange={(event) => setNote(event.target.value)} onBlur={() => void commit({ type: "note", capabilityId: capability.id, note })} />
                                          </label>
                                        ) : null}
                                        <button type="button" onClick={() => { setCriteriaFor(capability.id); setDraftCriteria({ ...capability.criteria }); closeMenu(); }}>Edit criteria text</button>
                                      </span>,
                                      document.body,
                                    ) : null}
                                  </span>
                                ) : null}
                              </th>
                              {levels.map((level) => {
                                const kind = cellState(state.current, state.target, level, pursuing);
                                const label = kind === "met" ? "MET" : kind === "now" ? "NOW" : kind === "gap" ? "GAP TO TARGET" : "";
                                return (
                                  <td key={level} className={`is-${kind}`}>
                                    {editing ? (
                                      <button type="button" onClick={() => void commit({ type: "level", capabilityId: capability.id, level })}>
                                        {label ? <b>{label}</b> : null}
                                        <span>{capability.criteria[level]}</span>
                                      </button>
                                    ) : (
                                      <>
                                        {label ? <b>{label}</b> : null}
                                        <span>{capability.criteria[level]}</span>
                                      </>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        }) : null}
                      </ChapterBlock>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
          <About open={aboutPage} onToggle={() => setAboutPage((value) => !value)} copy="Scores are set by your Weidert strategist and reviewed each trimester. Each capability is scored 1–5 against its own agreed target. Capabilities the client isn't pursuing don't count toward averages." />
        </>
      )}
      {criteriaFor && draftCriteria ? (
        <CriteriaDialog
          criteria={draftCriteria}
          onChange={setDraftCriteria}
          onClose={() => setCriteriaFor(null)}
          onSave={() => { const next = draftCriteria; const id = criteriaFor; setCriteriaFor(null); commit({ type: "criteria", capabilityId: id, criteria: next }); }}
        />
      ) : null}
      {initiativeFor ? (
        <InitiativeDialog
          initiative={initiativeFor}
          onClose={() => setInitiativeFor(null)}
          onSave={(initiative) => { setInitiativeFor(null); void commit({ type: "initiative", initiative }); }}
        />
      ) : null}
      {history ? (
        <div className="growth-drawer" role="dialog" aria-label="View history">
          <header>
            <strong>History</strong>
            <button type="button" onClick={() => setHistory(false)}>Close</button>
          </header>
          {growth && growth.changelog.length ? (
            <ul>
              {growth.changelog.map((entry, index) => (
                <li key={`${entry.at}-${index}`}>{entry.by} · {entry.entity}: {entry.field} {entry.from} → {entry.to} · {shortDate(entry.at)}</li>
              ))}
            </ul>
          ) : <p>No changes yet.</p>}
        </div>
      ) : null}
    </div>
  );
}

function snap(ratio: number): Level {
  const value = Math.round(1 + Math.min(1, Math.max(0, ratio)) * 4);
  return isLevel(value) ? value : 1;
}

function blankInitiative(growth: ClientGrowth): Initiative {
  const order = growth.initiatives.reduce((max, row) => Math.max(max, row.order), 0) + 1;
  return { id: crypto.randomUUID(), title: "", chapterId: chapters[0].id, impact: 3, effort: 3, linkedCapabilityIds: [], status: "idea", order };
}

function About({ open, onToggle, copy }: { open: boolean; onToggle: () => void; copy: string }) {
  return (
    <div className="mom-about">
      <button type="button" aria-expanded={open} onClick={onToggle}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M8 7.2v4.2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /><circle cx="8" cy="5" r="0.75" fill="currentColor" /></svg>
        About this data
      </button>
      {open ? <p>{copy}</p> : null}
    </div>
  );
}

function LevelLegend() {
  return (
    <span className="growth-key">
      <i className="met" />Met
      <i className="now" />Now
      <i className="gap" />Gap to target
      <i className="beyond" />Beyond target
      <i className="idle" />Not pursuing
    </span>
  );
}

function ChapterBlock({ name, summary, open, editing, active, onToggle, onActive, children }: {
  name: string;
  summary: string;
  open: boolean;
  editing: boolean;
  active: boolean;
  onToggle: () => void;
  onActive: (active: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <>
      <tr className="growth-chapter">
        <th colSpan={6}>
          <button type="button" aria-expanded={open} onClick={onToggle}>{name}</button>
          <span>· {summary}</span>
          {editing ? <button type="button" className="growth-chapter-toggle" onClick={() => onActive(!active)}>{active ? "Mark chapter inactive" : "Mark chapter active"}</button> : null}
        </th>
      </tr>
      {children}
    </>
  );
}

function useModal() {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    if (node && !node.open) node.showModal();
  }, []);
  return {
    ref: dialog,
    dismiss: () => dialog.current?.close(),
    onClick: (event: MouseEvent<HTMLDialogElement>) => {
      if (event.target === dialog.current) dialog.current?.close();
    },
  };
}

function CriteriaDialog({ criteria, onChange, onClose, onSave }: { criteria: Criteria; onChange: (criteria: Criteria) => void; onClose: () => void; onSave: () => void }) {
  const modal = useModal();
  return (
    <dialog ref={modal.ref} className="budget-dialog" aria-labelledby="criteria-title" onClose={onClose} onClick={modal.onClick}>
      <div className="budget-sheet">
        <div className="budget-sheet-head">
          <h2 id="criteria-title">Edit criteria text</h2>
          <button type="button" className="budget-close" aria-label="Close" onClick={modal.dismiss}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4 4 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          </button>
        </div>
        <p className="growth-warn">This changes the template for all clients.</p>
        <div className="growth-form">
          {levels.map((level) => (
            <label key={level} className="growth-field">
              Level {level}
              <textarea value={criteria[level]} onChange={(event) => onChange({ ...criteria, [level]: event.target.value })} />
            </label>
          ))}
          <div className="budget-editor-actions">
            <button type="button" onClick={modal.dismiss}>Cancel</button>
            <button type="button" onClick={onSave}>Save</button>
          </div>
        </div>
      </div>
    </dialog>
  );
}

function InitiativeDialog({ initiative, onClose, onSave }: { initiative: Initiative; onClose: () => void; onSave: (initiative: Initiative) => void }) {
  const modal = useModal();
  const [title, setTitle] = useState(initiative.title);
  const [chapterId, setChapterId] = useState(initiative.chapterId);
  const [impact, setImpact] = useState<Level>(initiative.impact);
  const [effort, setEffort] = useState<Level>(initiative.effort);
  const [linked, setLinked] = useState(initiative.linkedCapabilityIds);
  const [status, setStatus] = useState<InitiativeStatus>(initiative.status);
  const options = capabilitiesIn(chapterId);
  return (
    <dialog ref={modal.ref} className="budget-dialog" aria-labelledby="initiative-title" onClose={onClose} onClick={modal.onClick}>
      <div className="budget-sheet">
        <div className="budget-sheet-head">
          <h2 id="initiative-title">{initiative.title ? "Edit initiative" : "Add initiative"}</h2>
          <button type="button" className="budget-close" aria-label="Close" onClick={modal.dismiss}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4 4 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          </button>
        </div>
        <div className="growth-form">
          <label className="growth-field">
            Title
            <input value={title} maxLength={80} onChange={(event) => setTitle(event.target.value)} />
          </label>
          <div className="growth-field">
            <span>Chapter</span>
            <Select label="Chapter" value={chapterId} onChange={(value) => { setChapterId(value); setLinked([]); }} options={chapters.map((chapter) => ({ value: chapter.id, label: chapter.name }))} />
          </div>
          <div className="growth-scales">
            <div className="growth-field">
              <span>Impact</span>
              <span className="growth-segments">{levels.map((level) => <button key={level} type="button" aria-pressed={impact === level} onClick={() => setImpact(level)}>{level}</button>)}</span>
            </div>
            <div className="growth-field">
              <span>Effort</span>
              <span className="growth-segments">{levels.map((level) => <button key={level} type="button" aria-pressed={effort === level} onClick={() => setEffort(level)}>{level}</button>)}</span>
            </div>
          </div>
          <div className="growth-field">
            <span>Linked capabilities</span>
            <Select
              multiple
              label="Linked capabilities"
              placeholder="None selected"
              value={linked}
              onChange={setLinked}
              options={options.map((capability) => ({ value: capability.id, label: capability.name }))}
            />
          </div>
          <div className="growth-field">
            <span>Status</span>
            <Select
              label="Status"
              value={status}
              onChange={(value) => setStatus(value as InitiativeStatus)}
              options={[
                { value: "idea", label: "Idea" },
                { value: "planned", label: "Planned" },
                { value: "in progress", label: "In progress" },
                { value: "done", label: "Done" },
              ]}
            />
          </div>
          <div className="budget-editor-actions">
            <button type="button" onClick={modal.dismiss}>Cancel</button>
            <button type="button" onClick={() => onSave({ ...initiative, title, chapterId, impact, effort, linkedCapabilityIds: linked, status })}>Save</button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
