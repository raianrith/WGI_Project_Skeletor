"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { ArrowRight, Database, HeartPulse, LayoutDashboard, type LucideIcon } from "lucide-react";
import { useAudience } from "@/lib/audience";
import { schedule, sources } from "@/lib/data-sources";
import { duration, easeInOut, easeOut } from "@/lib/motion";
import { readRecent, relativeVisit, writeRecent, type RecentVisit } from "@/lib/recent-clients";
import { accountInitials, type SessionPayload } from "@/lib/session";
import { clients, type ClientId } from "@/lib/sample";
import { signOut } from "../login/actions";
import { ClientMark } from "../components/client-mark";
import "./enter.css";

type PortalId = "health" | "overview" | "data";

const portals: {
  id: PortalId;
  title: string;
  copy: string;
  href: string;
  scope: "all" | "client";
  icon: LucideIcon;
  key: string;
  internal?: boolean;
}[] = [
  { id: "health", title: "All Clients Health", copy: "Every client on one page, with the ones that need attention first.", href: "/wire", scope: "all", icon: HeartPulse, key: "1", internal: true },
  { id: "overview", title: "Client Overview", copy: "Goals, roadmap, and delivery for one client.", href: "/", scope: "client", icon: LayoutDashboard, key: "2" },
  { id: "data", title: "Client Data", copy: "Sources, refreshes, coverage, cost, and access for one client.", href: "/data", scope: "client", icon: Database, key: "3" },
];

function dayPart(date = new Date()) {
  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", hour: "numeric", hourCycle: "h23" }).format(date));
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function firstName(name?: string) {
  return name?.trim().split(/\s+/)[0] ?? "";
}

function asOf(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function PortalChooser({ session }: { session: SessionPayload | null }) {
  const { allowed, scope, setScope } = useAudience();
  const router = useRouter();
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const calm = mounted && reduced === true;
  const [menu, setMenu] = useState(false);
  const [ready, setReady] = useState(false);
  const [recent, setRecent] = useState<RecentVisit[]>([]);
  const [leaving, setLeaving] = useState<PortalId | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const email = session?.email ?? "";
  const name = firstName(session?.name);
  const greeting = `${dayPart()}${name ? `, ${name}` : ""}`;
  const words = greeting.split(" ");
  const many = allowed.length > 1;
  const visible = portals.filter((item) => item.id !== "health" || many);
  const fallback = allowed.find((id) => !clients[id].standIn) ?? allowed[0];
  const lastId = scope !== "all" && allowed.includes(scope) ? scope : fallback;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const stored = readRecent(email).filter((item) => allowed.includes(item.id));
    setRecent(stored);
    setReady(true);
  }, [allowed, email]);

  useEffect(() => {
    if (!menu) return;
    function close(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenu(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenu(false);
    }
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (menuRef.current?.contains(target)) return;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      const portal = visible.find((item) => item.key === event.key);
      if (!portal) return;
      event.preventDefault();
      openPortal(portal);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function openPortal(portal: (typeof portals)[number]) {
    if (leaving) return;
    const nextScope = portal.scope === "all" ? "all" : lastId;
    if (!nextScope) return;
    setLeaving(portal.id);
    if (nextScope !== "all") setRecent(writeRecent(email, nextScope));
    setScope(nextScope);
    window.setTimeout(() => router.push(portal.href), calm ? 0 : Math.round(duration.fast * 1000));
  }

  function openClient(id: ClientId) {
    setRecent(writeRecent(email, id));
    setScope(id);
    router.push("/");
  }

  const chips = ready
    ? (recent.length ? recent : allowed.slice(0, 6).map((id) => ({ id, at: 0 }))).slice(0, 6)
    : [];

  return (
    <div className="enter">
      <div className="enter-fade" aria-hidden="true" />
      <motion.div
        className="enter-glow"
        aria-hidden="true"
        initial={false}
        animate={mounted && !calm ? { x: [-20, 20] } : { x: 0 }}
        transition={mounted && !calm ? { duration: 20, repeat: Infinity, repeatType: "mirror", ease: easeInOut } : { duration: 0 }}
      />
      <header className="enter-bar">
        <p className="enter-word"><i aria-hidden="true" />WGI 360</p>
        <div className="enter-account" ref={menuRef}>
          <button type="button" className="enter-avatar" aria-haspopup="menu" aria-expanded={menu} aria-label="Account menu" onClick={() => setMenu((value) => !value)}>
            {accountInitials(session ?? {})}
          </button>
          {menu ? (
            <div className="enter-menu" role="menu">
              <p>{session?.name || "Weidert account"}</p>
              {session?.email ? <p className="enter-mail">{session.email}</p> : null}
              <Link href="/settings" role="menuitem" onClick={() => setMenu(false)}>Settings</Link>
              <form action={signOut}>
                <button type="submit" role="menuitem">Sign out</button>
              </form>
            </div>
          ) : null}
        </div>
      </header>
      <main className="enter-stage">
        <h1>
          {words.map((word, index) => (
            <motion.span
              key={`${word}-${index}`}
              suppressHydrationWarning
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: calm ? duration.fast : duration.base, delay: calm ? 0 : index * 0.06, ease: easeOut }}
            >
              {word}{index < words.length - 1 ? "\u00A0" : ""}
            </motion.span>
          ))}
        </h1>
        <motion.p
          className="enter-sub"
          suppressHydrationWarning
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: calm ? duration.fast : duration.base, delay: calm ? 0 : words.length * 0.06, ease: easeOut }}
        >
          Pick up where you left off.
        </motion.p>
        <div className="enter-grid">
          {visible.map((portal, index) => (
            <PortalCard
              key={portal.id}
              portal={portal}
              index={index}
              calm={calm}
              leaving={leaving === portal.id}
              dimmed={leaving != null && leaving !== portal.id}
              lastId={lastId}
              clientCount={allowed.length}
              onOpen={() => openPortal(portal)}
            />
          ))}
        </div>
        <section className="enter-recent" aria-label="Recent clients">
          <div className="enter-recent-head">
            <p>Recent clients</p>
            <Link href="/clients">View all</Link>
          </div>
          <div className="enter-chips">
            {ready ? chips.map((item, index) => (
              <motion.a
                key={item.id}
                className="enter-chip"
                suppressHydrationWarning
                href="/"
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  event.preventDefault();
                  openClient(item.id);
                }}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: calm ? duration.fast : duration.base, delay: calm ? 0 : index * 0.04, ease: easeOut }}
              >
                <ClientMark id={item.id} />
                <strong>{clients[item.id].name}</strong>
                {item.at ? <span>{relativeVisit(item.at)}</span> : null}
              </motion.a>
            )) : (
              <>
                <span className="enter-skel" aria-hidden="true"><i /></span>
                <span className="enter-skel" aria-hidden="true"><i /></span>
                <span className="enter-skel" aria-hidden="true"><i /></span>
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

function PortalCard({
  portal,
  index,
  calm,
  leaving,
  dimmed,
  lastId,
  clientCount,
  onOpen,
}: {
  portal: (typeof portals)[number];
  index: number;
  calm: boolean;
  leaving: boolean;
  dimmed: boolean;
  lastId: ClientId | undefined;
  clientCount: number;
  onOpen: () => void;
}) {
  const reduced = useReducedMotion() === true;
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const rotateX = useSpring(tiltX, { stiffness: 300, damping: 30 });
  const rotateY = useSpring(tiltY, { stiffness: 300, damping: 30 });
  const frame = useRef(0);
  const Icon = portal.icon;
  const countDelay = calm ? 0 : index * 0.08 + duration.base;

  function move(event: React.PointerEvent<HTMLAnchorElement>) {
    if (reduced || event.pointerType !== "mouse") return;
    const node = event.currentTarget;
    const rect = node.getBoundingClientRect();
    const clientX = event.clientX;
    const clientY = event.clientY;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const px = (clientX - rect.left) / rect.width - 0.5;
      const py = (clientY - rect.top) / rect.height - 0.5;
      tiltY.set(px * 8);
      tiltX.set(py * -8);
      node.style.setProperty("--x", `${clientX - rect.left}px`);
      node.style.setProperty("--y", `${clientY - rect.top}px`);
    });
  }

  function leave(event: React.PointerEvent<HTMLAnchorElement>) {
    cancelAnimationFrame(frame.current);
    tiltX.set(0);
    tiltY.set(0);
    event.currentTarget.style.removeProperty("--x");
    event.currentTarget.style.removeProperty("--y");
  }

  return (
    <motion.a
      className={`enter-card ${portal.id}`}
      href={portal.href}
      suppressHydrationWarning
      aria-keyshortcuts={portal.key}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        onOpen();
      }}
      onPointerMove={move}
      onPointerLeave={leave}
      style={reduced ? undefined : { rotateX, rotateY, transformPerspective: 900 }}
      initial={{ opacity: 0, y: 16 }}
      animate={leaving ? { opacity: 0, scale: 1.02, y: 0 } : dimmed ? { opacity: 0.4, scale: 1, y: 0 } : { opacity: 1, scale: 1, y: 0 }}
      whileHover={reduced ? undefined : { y: -4 }}
      whileTap={reduced ? undefined : { scale: 0.98 }}
      transition={{ duration: calm ? duration.fast : duration.base, delay: leaving || dimmed ? 0 : calm ? 0 : index * 0.08, ease: easeOut }}
    >
      <div className="enter-top">
        <span className={`enter-ico ${portal.id}`}><Icon size={20} strokeWidth={1.75} aria-hidden="true" /></span>
        <ArrowRight className="enter-arrow" size={18} strokeWidth={1.75} aria-hidden="true" />
      </div>
      <p className="enter-title">
        {portal.title}
        {portal.internal ? <span className="enter-pill">Internal</span> : null}
      </p>
      <p className="enter-copy">{portal.copy}</p>
      <footer className="enter-foot">
        {portal.id === "health" ? <span className="enter-live">Coming soon</span> : null}
        {portal.id === "overview" && lastId ? (
          <span className="enter-live">
            <ClientMark id={lastId} />
            Last opened: {clients[lastId].name}
          </span>
        ) : null}
        {portal.id === "data" && lastId ? (
          <span className="enter-live">
            <CountNum value={sources[lastId]?.length ?? 0} delay={countDelay} /> sources
            <span className="enter-sep" aria-hidden="true">·</span>
            Next refresh {asOf(schedule.next)}
          </span>
        ) : null}
        <kbd className="enter-kbd">{portal.key}</kbd>
      </footer>
    </motion.a>
  );
}

function CountNum({ value, delay }: { value: number; delay: number }) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced ? value : 0);
  useEffect(() => {
    if (reduced) {
      setShown(value);
      return;
    }
    const controls = animate(0, value, {
      duration: duration.slow,
      delay,
      ease: easeOut,
      onUpdate: (next) => setShown(Math.round(next)),
    });
    return () => controls.stop();
  }, [delay, reduced, value]);
  return <span className="enter-count">{shown}</span>;
}
