import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "../login/actions";
import { currentSession } from "@/lib/current-session";
import { clients } from "@/lib/sample";
import { accountInitials, accountLabel } from "@/lib/session";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const session = await currentSession();
  if (!session || session.role !== "wgi") redirect("/");
  const label = accountLabel(session);
  const membership = session.allClients
    ? "Opens every client account."
    : `Opens ${(session.clients ?? []).map((id) => clients[id]?.name).filter(Boolean).join(", ")}.`;

  return (
    <section className="account-panel" aria-label="Signed-in account">
      {session.photo ? (
        <img className="account-mark" src="/account/photo" alt="" />
      ) : (
        <div className="account-mark" aria-hidden="true">{accountInitials(session)}</div>
      )}
      <div>
        <h2>{label}</h2>
        {session.email && session.name ? <p>{session.email}</p> : null}
        <p>{session.ready ? membership : "Sign out, then sign in with Google so this session can show your name."}</p>
        {session.ready ? <Link href="/setup">Edit account</Link> : null}
      </div>
      <form action={signOut}>
        <button className="account-out" type="submit">Sign out</button>
      </form>
    </section>
  );
}
