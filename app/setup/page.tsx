import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { currentSession } from "@/lib/current-session";
import type { ClientId } from "@/lib/sample";
import { SESSION_COOKIE } from "@/lib/session";
import { SetupForm } from "./form";

export const metadata = { title: "Set Up Your Account" };

export default async function SetupPage({ searchParams }: { searchParams: Promise<{ part?: string }> }) {
  const session = await currentSession();
  if (!session || session.role !== "wgi" || !session.email) {
    const jar = await cookies();
    jar.delete(SESSION_COOKIE);
    redirect("/login");
  }
  const part = (await searchParams).part;
  const mode = session.ready && part === "profile" ? "profile" : session.ready && part === "roster" ? "roster" : "all";
  const selected = (session.clients ?? []).filter((id): id is ClientId => id === "pq" || id === "apex" || id === "northline");
  const title = mode === "profile" ? "Update Profile" : mode === "roster" ? "Update Client Roster" : session.ready ? "Your Account" : "Set Up Your Account";
  const detail = mode === "profile"
    ? "Change the name and photo on your Weidert sign-in."
    : mode === "roster"
      ? "Choose the clients you work on. All clients keeps every account."
      : session.ready
        ? "Update your name, photo, and the clients you work on."
        : "Write your name, add a photo if you want one, and pick the clients you work on.";

  return (
    <main className="setup">
      <section className="setup-panel">
        <h1>{title}</h1>
        <p>{detail}</p>
        <SetupForm
          email={session.email}
          name={session.name ?? ""}
          selected={selected}
          allClients={Boolean(session.allClients)}
          hasPhoto={Boolean(session.photo)}
          editing={Boolean(session.ready)}
          mode={mode}
        />
      </section>
    </main>
  );
}
